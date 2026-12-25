package com.fleetsense;

import com.fleetsense.Security.Account;
import jakarta.servlet.http.HttpServletRequest;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.SecureRandom;
import java.util.*;
import javax.crypto.Cipher;
import javax.crypto.spec.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@EnableScheduling
@RequestMapping("/api/reservations/{id}/documents/{kind:CIN|LICENCE}")
class RentalDocuments {
    private final RentalAccess access;
    private final Path file;
    RentalDocuments(RentalAccess access,@Value("${DOCUMENT_KEY_DIR:/app/keys}") String dir) {
        this.access=access;
        file=Path.of(dir,"documents.key");
    }

    private synchronized SecretKeySpec key() throws Exception {
        if(!Files.exists(file)) {
            if(access.db.queryForObject("select exists(select from rental_documents)",Boolean.class))
                throw new ResponseStatusException(SERVICE_UNAVAILABLE);
            var attr=PosixFilePermissions.asFileAttribute(PosixFilePermissions.fromString("rw-------"));
            Files.createFile(file,attr);
            Files.write(file,Security.random());
        }
        return new SecretKeySpec(Files.readAllBytes(file),"AES");
    }

    private byte[] crypt(UUID id,String kind,byte[] input,boolean encrypt) throws Exception {
        byte[] nonce=new byte[12];
        if(encrypt) new SecureRandom().nextBytes(nonce);
        else System.arraycopy(input,0,nonce,0,12);
        var cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,key(),new GCMParameterSpec(128,nonce));
        cipher.updateAAD((id+"/"+kind).getBytes(StandardCharsets.UTF_8));
        if(!encrypt) return cipher.doFinal(input,12,input.length-12);
        var encrypted=cipher.doFinal(input);
        return ByteBuffer.allocate(12+encrypted.length).put(nonce).put(encrypted).array();
    }

    private void check(Account user,UUID id,boolean write) {
        if(user.role().equals("ADMIN") || write&&!user.role().equals("CUSTOMER"))
            throw new ResponseStatusException(FORBIDDEN);
        var t=access.lock(user,id);
        if(!t.status().equals("CONFIRMED")||t.expired()) throw new ResponseStatusException(CONFLICT);
    }

    @Transactional
    @PostMapping(consumes={"image/jpeg","image/png"})
    void upload(@AuthenticationPrincipal Account user,@PathVariable UUID id,@PathVariable String kind,
                HttpServletRequest req) throws Exception {
        if(!user.role().equals("CUSTOMER")) throw new ResponseStatusException(FORBIDDEN);
        var bytes=req.getInputStream().readNBytes(5242881);
        if(bytes.length>5242880) throw new ResponseStatusException(PAYLOAD_TOO_LARGE);
        var normalized=VehiclePhotos.normalize(bytes);
        check(user,id,true);
        access.db.update("""
            insert into rental_documents(reservation_id,kind,encrypted) values(?,?,?)
            on conflict(reservation_id,kind) do update set encrypted=excluded.encrypted,uploaded_at=now()
            """,id,kind,crypt(id,kind,normalized,true));
    }

    @Transactional
    @GetMapping(produces="image/jpeg")
    byte[] read(@AuthenticationPrincipal Account user,@PathVariable UUID id,@PathVariable String kind) throws Exception {
        check(user,id,false);
        var rows=access.db.queryForList("select encrypted from rental_documents where reservation_id=? and kind=?",byte[].class,id,kind);
        if(rows.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        return crypt(id,kind,rows.getFirst(),false);
    }

    @Transactional
    @PostMapping("/remove")
    void remove(@AuthenticationPrincipal Account user,@PathVariable UUID id,@PathVariable String kind) {
        check(user,id,true);
        access.db.update("delete from rental_documents where reservation_id=? and kind=?",id,kind);
    }

    @Scheduled(fixedDelay=3600000)
    void purge() {
        access.db.update("""
            delete from rental_documents d using reservations r where r.id=d.reservation_id
            and (r.status<>'CONFIRMED' or r.ends_at<=now() or d.uploaded_at<now()-interval '30 days')
            """);
    }
}
