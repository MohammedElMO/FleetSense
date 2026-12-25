package com.fleetsense;

import com.fleetsense.Security.Account;
import jakarta.servlet.http.HttpServletRequest;
import java.awt.Color;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api")
class VehiclePhotos {
    private final JdbcTemplate db;
    private final Rentals rentals;
    private static final int MAX_BYTES = 5 * 1024 * 1024;

    VehiclePhotos(JdbcTemplate db, Rentals rentals) {
        this.db = db;
        this.rentals = rentals;
    }

    @GetMapping(value="/public/photos/{id}", produces="image/jpeg")
    byte[] publicImage(@PathVariable UUID id) {
        return read(new Account(null,"","","CUSTOMER",null),id);
    }

    @GetMapping(value="/photos/{id}", produces="image/jpeg")
    byte[] read(@AuthenticationPrincipal Account user, @PathVariable UUID id) {
        var rows = db.queryForList("""
            select i.jpeg from vehicle_images i
            join vehicles v on v.id=i.vehicle_id join agencies a on a.id=v.agency_id
            where i.id=? and i.jpeg is not null and a.approved and
              (?='ADMIN' or (?='AGENCY' and v.agency_id=?) or (?='CUSTOMER' and v.active))
            """, byte[].class, id, user.role(), user.role(), user.agency(), user.role());
        if (rows.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        return rows.getFirst();
    }

    @Transactional
    @PostMapping(value="/manage/vehicles/{id}/photo", consumes={"image/jpeg","image/png"})
    void upload(@AuthenticationPrincipal Account user, @PathVariable UUID id,
                @RequestParam(defaultValue="0") int position, HttpServletRequest request) throws IOException {
        if (position<0 || position>=6) throw new ResponseStatusException(BAD_REQUEST);
        byte[] bytes = request.getInputStream().readNBytes(MAX_BYTES + 1);
        if (bytes.length > MAX_BYTES) throw new ResponseStatusException(PAYLOAD_TOO_LARGE);
        byte[] cover = normalize(bytes);
        var vehicle = rentals.lock(user, id);
        UUID photo = UUID.randomUUID();
        db.update("""
            insert into vehicle_images(id,agency_id,vehicle_id,object_key,position,jpeg)
            values (?,?,?,?,?,?) on conflict(vehicle_id,position) do update
            set id=excluded.id,object_key=excluded.object_key,jpeg=excluded.jpeg
            """, photo, vehicle.get("agency_id"), id, photo+".jpg",position,cover);
    }

    @Transactional
    @PostMapping("/manage/vehicles/{id}/remove-photo")
    void remove(@AuthenticationPrincipal Account user, @PathVariable UUID id,
                @RequestParam(defaultValue="0") int position) {
        if (position<0 || position>=6) throw new ResponseStatusException(BAD_REQUEST);
        rentals.lock(user,id);
        db.update("delete from vehicle_images where vehicle_id=? and position=? and jpeg is not null",id,position);
    }

    // Check dimensions before decoding. Re-encoding strips embedded location and camera metadata.
    static byte[] normalize(byte[] bytes) {
        try (var input = new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new ResponseStatusException(UNSUPPORTED_MEDIA_TYPE);
            var reader = readers.next();
            try {
                if (!reader.getFormatName().matches("(?i)jpeg|png"))
                    throw new ResponseStatusException(UNSUPPORTED_MEDIA_TYPE);
                reader.setInput(input,true,true);
                int w = reader.getWidth(0), h = reader.getHeight(0);
                if (w <= 0 || h <= 0 || (long)w*h > 20_000_000 || Math.max(w,h)>16384)
                    throw new ResponseStatusException(UNSUPPORTED_MEDIA_TYPE);
                double scale = Math.min(1, 1280.0 / Math.max(w,h));
                var image = new BufferedImage(Math.max(1,(int)(w*scale)),
                    Math.max(1,(int)(h*scale)), BufferedImage.TYPE_INT_RGB);
                var g = image.createGraphics();
                try {
                    g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BILINEAR);
                    g.drawImage(reader.read(0),0,0,image.getWidth(),image.getHeight(),Color.WHITE,null);
                } finally { g.dispose(); }
                var output = new ByteArrayOutputStream();
                ImageIO.write(image,"jpeg",output);
                return output.toByteArray();
            } finally { reader.dispose(); }
        } catch (IOException | IllegalArgumentException ex) {
            throw new ResponseStatusException(UNSUPPORTED_MEDIA_TYPE);
        }
    }
}
