package com.fleetsense;

import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static com.fleetsense.Security.*;

@RestController
@RequestMapping("/api")
class Accounts {
    final JdbcTemplate db;
    final Security security;
    final BCryptPasswordEncoder passwords;
    final MailSender mail;
    Accounts(JdbcTemplate db,Security security,BCryptPasswordEncoder passwords,MailSender mail) {
        this.db=db; this.security=security; this.passwords=passwords; this.mail=mail;
    }

    UUID create(String email,String name,String password,boolean enabled) {
        if(password.length()<10 || password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)
            throw new ResponseStatusException(BAD_REQUEST);
        return db.queryForObject("""
            insert into users(email,display_name,password_hash,enabled) values(lower(?),?,?,?) returning id
            """,UUID.class,email.trim(),name.trim(),passwords.encode(password),enabled);
    }

    @Bean ApplicationRunner bootstrap(@Value("${ADMIN_EMAIL:}") String email,
                                      @Value("${ADMIN_PASSWORD:}") String password,
                                      org.springframework.transaction.support.TransactionTemplate tx) {
        return args -> {
            if (!email.isBlank() && !password.isBlank()) tx.executeWithoutResult(status -> {
                if (db.queryForObject("select exists(select from user_roles where role_code='ADMIN')",Boolean.class)) return;
                UUID id=create(email,"Administrator",password,true);
                db.update("insert into user_roles(user_id,role_code) values(?,'ADMIN')",id);
            });
        };
    }

    record Registration(@NotBlank @Email @Size(max=200) String email,@NotBlank @Size(max=100) String name,
                        @NotBlank String password,@NotNull @Pattern(regexp="CUSTOMER|AGENCY") String role,
                        @Size(max=80) String city) {}

    @Transactional @PostMapping("/auth/register")
    void register(@Valid @RequestBody Registration r) {
        boolean agency=r.role.equals("AGENCY");
        UUID id=create(r.email,r.name,r.password,agency);
        if(agency) {
            if(r.city==null || r.city.isBlank()) throw new ResponseStatusException(BAD_REQUEST);
            UUID a=db.queryForObject("insert into agencies(name) values(?) returning id",UUID.class,r.name.trim());
            db.update("insert into agency_members(agency_id,user_id,role_code) values(?,?,'AGENCY')",a,id);
            db.update("insert into branches(agency_id,name,city) values(?,'Main',?)",a,r.city.trim());
        } else {
            db.update("insert into user_roles(user_id,role_code) values(?,'CUSTOMER')",id);
            String code=token();
            db.update("update users set verification_hash=?,verify_until=now()+interval '1 day' where id=?",hash(code),id);
            var message=new SimpleMailMessage();
            message.setFrom("accounts@fleetsense.local");
            message.setTo(r.email);
            message.setSubject("Verify your FleetSense account");
            message.setText("Paste this code into FleetSense within 24 hours:\n"+code);
            mail.send(message);
        }
    }

    record Code(@NotBlank String code) {}
    @PostMapping("/auth/verify")
    void verify(@Valid @RequestBody Code code) {
        if(db.update("""
            update users set enabled=true,verification_hash=null,verify_until=null
            where verification_hash=? and verify_until>now()
            """,hash(code.code.trim()))!=1) throw new ResponseStatusException(BAD_REQUEST);
    }

    record Login(@NotBlank String email,@NotBlank @Size(max=72) String password) {}
    @PostMapping("/auth/login")
    Account login(@Valid @RequestBody Login r,HttpServletResponse res) {
        var rows=db.queryForList("select id,password_hash from users where lower(email)=lower(?)",r.email.trim());
        if(rows.isEmpty() || !passwords.matches(r.password,(String)rows.getFirst().get("password_hash")))
            throw new ResponseStatusException(UNAUTHORIZED);
        var account=security.account((UUID)rows.getFirst().get("id"));
        if(account==null) throw new ResponseStatusException(FORBIDDEN);
        return security.issue(account,res);
    }

    @GetMapping("/me") Account me(@AuthenticationPrincipal Account user) { return user; }

    @Transactional @PostMapping("/auth/refresh")
    Account refresh(@CookieValue(value="fs_refresh",defaultValue="") String token,HttpServletResponse res) {
        var ids=db.queryForList("""
            update refresh_tokens set revoked_at=now() where token_hash=? and revoked_at is null
            and expires_at>now() returning user_id
            """,UUID.class,hash(token));
        var user=ids.isEmpty()?null:security.account(ids.getFirst());
        if(user==null) throw new ResponseStatusException(UNAUTHORIZED);
        return security.issue(user,res);
    }

    @PostMapping("/auth/logout")
    void logout(@CookieValue(value="fs_refresh",defaultValue="") String token,HttpServletResponse res) {
        db.update("update refresh_tokens set revoked_at=now() where token_hash=?",hash(token));
        security.cookies(res,"","");
    }

    @GetMapping("/admin/agencies")
    List<Map<String,Object>> agencies() {
        return db.queryForList("""
            select a.id,a.name,a.approved,u.email,b.city from agencies a
            join agency_members m on m.agency_id=a.id join users u on u.id=m.user_id
            join branches b on b.agency_id=a.id order by a.created_at desc
            """);
    }
    @PostMapping("/admin/agencies/{id}/approve")
    void approve(@PathVariable UUID id) {
        if(db.update("update agencies set approved=true where id=?",id)==0)
            throw new ResponseStatusException(NOT_FOUND);
    }
}
