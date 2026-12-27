package com.fleetsense;

import com.fleetsense.Security.Account;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import static com.fleetsense.Rentals.*;

@RestController
@RequestMapping("/api")
class CustomerJourney {
    private final JdbcTemplate db;
    private final RentalAccess access;
    CustomerJourney(JdbcTemplate db,RentalAccess access){this.db=db;this.access=access;}

    static void customer(Account u){
        if(!"CUSTOMER".equals(u.role())) throw new ResponseStatusException(FORBIDDEN);
    }

    @GetMapping("/customer/favorites")
    List<UUID> saved(@AuthenticationPrincipal Account u){
        customer(u);
        return db.queryForList("select vehicle_id from favorite_vehicles where user_id=? order by saved_at desc",UUID.class,u.id());
    }

    @PostMapping("/customer/favorites/{vehicle}")
    void favorite(@AuthenticationPrincipal Account u,@PathVariable UUID vehicle,@RequestParam boolean save){
        customer(u);
        if(!save){
            db.update("delete from favorite_vehicles where user_id=? and vehicle_id=?",u.id(),vehicle);
            return;
        }
        if(db.update("""
            insert into favorite_vehicles(user_id,vehicle_id)
            select ?,v.id from vehicles v join agencies a on v.agency_id=a.id
            where v.id=? and v.active and a.approved
            on conflict(user_id,vehicle_id) do update set saved_at=excluded.saved_at
            """,u.id(),vehicle)==0)throw new ResponseStatusException(NOT_FOUND);
    }

    record Pin(@NotNull @DecimalMin("-90") @DecimalMax("90") Double latitude,
               @NotNull @DecimalMin("-180") @DecimalMax("180") Double longitude) {}

    @GetMapping("/manage/branches")
    List<Map<String,Object>> branches(@AuthenticationPrincipal Account u){
        return db.queryForList("""
            select b.id,a.name agency,b.name,b.city,b.latitude,b.longitude
            from branches b join agencies a on b.agency_id=a.id where (? or a.id=?) order by a.name,b.city
            """,u.role().equals("ADMIN"),u.agency());
    }

    @PostMapping("/manage/branches/{id}/pin")
    void pin(@AuthenticationPrincipal Account u,@PathVariable UUID id,@Valid @RequestBody Pin pin){
        if(db.update("update branches set latitude=?,longitude=? where id=? and (? or agency_id=?)",
            pin.latitude(),pin.longitude(),id,u.role().equals("ADMIN"),u.agency())!=1)
            throw new ResponseStatusException(NOT_FOUND);
    }

    @GetMapping("/public/calendar/{id}")
    List<String> availability(@AuthenticationPrincipal Account u,@PathVariable UUID id,
                              @RequestParam LocalDate month,@RequestParam(required=false) UUID except){
        if(except!=null && (u==null||!Boolean.TRUE.equals(db.queryForObject("""
            select exists(select from reservations r join customer_profiles c on c.id=r.customer_id
                where r.id=? and r.vehicle_id=? and c.user_id=?)
            """,Boolean.class,except,id,u.id()))))throw new ResponseStatusException(NOT_FOUND);
        LocalDate first=month.withDayOfMonth(1);
        return db.queryForList("""
            select distinct d.day::date::text from generate_series(?::date::timestamp,
                ?::date::timestamp,interval '1 day') d(day)
            join reservations r on r.starts_at<((d.day+interval '1 day') at time zone 'Africa/Casablanca')
                and r.ends_at>(d.day at time zone 'Africa/Casablanca')
            join vehicles v on r.vehicle_id=v.id join agencies a on a.id=v.agency_id
            where r.vehicle_id=? and a.approved and v.active and r.id is distinct from ?
              and r.status in ('PENDING','CONFIRMED','ACTIVE') order by 1
            """,String.class,first,first.plusMonths(1).minusDays(1),id,except);
    }

    record Dates(@NotNull LocalDate start,@NotNull LocalDate end,@NotNull @Positive BigDecimal rate) {}

    private void checkWindow(RentalAccess.Trip t,Dates dates){
        checkDates(dates.start(),dates.end());
        boolean free=Boolean.TRUE.equals(db.queryForObject("""
            select exists(select from vehicles v join agencies a on v.agency_id=a.id
              where v.id=? and a.approved and v.active and v.daily_rate_mad=? and not exists(
                select from reservations r where r.vehicle_id=v.id and r.id<>?
                and r.status in ('PENDING','CONFIRMED','ACTIVE') and starts_at<? and ends_at>?))
            """,Boolean.class,t.vehicle(),dates.rate(),t.id(),midnight(dates.end()),midnight(dates.start())));
        RentalFlow.require(free);
    }

    private void editable(RentalAccess.Trip t){
        RentalFlow.require(t.future() && Set.of("PENDING","CONFIRMED").contains(t.status()));
        RentalFlow.require(!db.queryForObject("""
            select exists(select from rental_contracts c left join payments p on p.contract_id=c.id
                where c.reservation_id=? and (c.signed_at is not null or p.status='PAID'))
              or exists(select from reservations where (id=? and extension_of is not null)
                or (extension_of=? and status in ('PENDING','CONFIRMED','ACTIVE')))
            """,Boolean.class,t.id(),t.id(),t.id()));
    }

    private void apply(UUID id,Dates d,BigDecimal total){
        db.update("""
            update reservations set starts_at=?,ends_at=?,quoted_mad=?,
            proposed_start=null,proposed_end=null,proposed_total=null where id=?
            """,midnight(d.start()),midnight(d.end()),total,id);
        db.update("update rental_contracts set total_mad=?,pdf=null where reservation_id=? and signed_at is null",total,id);
    }

    @Transactional @PostMapping("/reservations/{id}/dates")
    void change(@AuthenticationPrincipal Account u,@PathVariable UUID id,@Valid @RequestBody Dates d,
                @RequestParam(defaultValue="false") boolean extend){
        customer(u);
        var t=access.lock(u,id);
        checkWindow(t,d);
        BigDecimal total=d.rate().multiply(BigDecimal.valueOf(ChronoUnit.DAYS.between(d.start(),d.end())));
        if(extend){
            RentalFlow.require(Set.of("CONFIRMED","ACTIVE").contains(t.status())&&!t.expired());
            RentalFlow.require(db.update("""
                insert into reservations(agency_id,vehicle_id,customer_id,starts_at,ends_at,quoted_mad,status,extension_of)
                select agency_id,vehicle_id,customer_id,ends_at,?,?,'PENDING',id from reservations
                where id=? and ends_at=? and proposed_start is null
                """,midnight(d.end()),total,id,midnight(d.start()))==1);
        }else{
            editable(t);
            if(t.status().equals("PENDING"))apply(id,d,total);
            else db.update("update reservations set proposed_start=?,proposed_end=?,proposed_total=? where id=?",
                d.start(),d.end(),total,id);
        }
    }

    @Transactional @PostMapping("/reservations/{id}/date-decision")
    void review(@AuthenticationPrincipal Account u,@PathVariable UUID id,@RequestParam boolean accept){
        var t=access.lock(u,id);
        if(!accept){
            db.update("update reservations set proposed_start=null,proposed_end=null,proposed_total=null where id=?",id);
            return;
        }
        RentalFlow.staff(u);
        editable(t);
        RentalFlow.require(t.status().equals("CONFIRMED"));
        var dates=db.query("""
            select proposed_start,proposed_end,proposed_total/(proposed_end-proposed_start) as rate
            from reservations where id=? and proposed_start is not null
            """,(rs,i)->new Dates(rs.getObject(1,LocalDate.class),rs.getObject(2,LocalDate.class),rs.getBigDecimal(3)),id);
        RentalFlow.require(!dates.isEmpty());
        var d=dates.getFirst();
        checkWindow(t,d);
        apply(id,d,d.rate().multiply(BigDecimal.valueOf(ChronoUnit.DAYS.between(d.start(),d.end()))));
    }
}
