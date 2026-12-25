package com.fleetsense;

import com.fleetsense.Security.Account;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api")
class Dashboard {
    private final JdbcTemplate db;
    Dashboard(JdbcTemplate db) { this.db=db; }

    @GetMapping("/manage/finance")
    List<Map<String,Object>> finance(@AuthenticationPrincipal Account user) {
        return db.queryForList("""
            select period_key as "month", sum(paid) paid, sum(cost) cost from (
              select to_char(created_at at time zone 'Africa/Casablanca','YYYY-MM') as period_key,
                     amount_mad paid,0 cost from payments where status='PAID' and method is distinct from 'DEMO'
                     and (?='ADMIN' or agency_id=?)
              union all
              select to_char(incurred_on,'YYYY-MM'),0,amount_mad from vehicle_expenses
              where (?='ADMIN' or agency_id=?)
            ) amounts group by period_key order by period_key desc
            """,user.role(),user.agency(),user.role(),user.agency());
    }

    @GetMapping("/manage/service-log")
    List<Map<String,Object>> maintenance(@AuthenticationPrincipal Account user) {
        return db.queryForList("""
            select r.id,v.registration,a.name agency,r.status,
              to_char(r.starts_at at time zone 'Africa/Casablanca','YYYY-MM-DD HH24:MI') started,
              case when isfinite(r.ends_at) then to_char(r.ends_at at time zone 'Africa/Casablanca','YYYY-MM-DD HH24:MI') end finished
            from reservations r join vehicles v on r.vehicle_id=v.id join agencies a on a.id=r.agency_id
            where r.kind='MAINTENANCE' and (?='ADMIN' or r.agency_id=?) order by r.starts_at desc
            """,user.role(),user.agency());
    }

    @GetMapping("/admin/users")
    List<Map<String,Object>> users() {
        return db.queryForList("""
            select u.id,u.display_name name,u.email,u.enabled,u.verification_hash is not null pending,
              coalesce(r.role_code,m.role_code) role from users u
            left join user_roles r on r.user_id=u.id left join agency_members m on m.user_id=u.id
            order by u.created_at desc
            """);
    }

    @Transactional @PostMapping("/admin/users/{id}/access")
    void access(@PathVariable UUID id,@RequestParam boolean enabled) {
        if(db.update("""
            update users set enabled=? where id=? and verification_hash is null
            and not exists(select from user_roles where user_id=? and role_code='ADMIN')
            """,enabled,id,id)==0) throw new ResponseStatusException(CONFLICT);
        if(!enabled) db.update("update refresh_tokens set revoked_at=now() where user_id=? and revoked_at is null",id);
    }

    record Name(@NotBlank @Size(max=100) String name) {}
    @Transactional @PostMapping("/admin/agencies/{id}/name")
    void rename(@PathVariable UUID id,@Valid @RequestBody Name body) {
        if(db.update("update agencies set name=? where id=?",body.name.trim(),id)==0)
            throw new ResponseStatusException(NOT_FOUND);
        db.update("update users set display_name=? where id in (select user_id from agency_members where agency_id=?)",
            body.name.trim(),id);
    }

    @Transactional @PostMapping("/profile")
    void profile(@AuthenticationPrincipal Account user,@Valid @RequestBody Name body) {
        if(!user.role().equals("CUSTOMER")) throw new ResponseStatusException(FORBIDDEN);
        db.update("update users set display_name=? where id=?",body.name.trim(),user.id());
        db.update("update customer_profiles set full_name=? where user_id=?",body.name.trim(),user.id());
    }

    record Rating(@Min(1) @Max(5) int stars,@Size(max=500) String comment) {}
    @PostMapping("/reservations/{id}/review")
    void review(@AuthenticationPrincipal Account user,@PathVariable UUID id,@Valid @RequestBody Rating body) {
        if(!user.role().equals("CUSTOMER")) throw new ResponseStatusException(FORBIDDEN);
        if(db.update("""
            insert into reviews(reservation_id,agency_id,stars,comment)
            select r.id,r.agency_id,?,? from reservations r join customer_profiles p on r.customer_id=p.id
            where r.id=? and r.status='COMPLETED' and p.user_id=?
            """,body.stars,body.comment,id,user.id())!=1) throw new ResponseStatusException(CONFLICT);
    }
}
