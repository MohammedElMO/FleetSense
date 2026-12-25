package com.fleetsense;

import com.fleetsense.Security.Account;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@RestController
@RequestMapping("/api/manage")
class FleetCosts {
    private final JdbcTemplate db;
    FleetCosts(JdbcTemplate db) { this.db=db; }

    record Entry(@NotNull UUID vehicle,
                 @NotNull @Pattern(regexp="Insurance|Tax|Fuel|Maintenance|Repairs|Cleaning|Parking|Other") String category,
                 @NotNull LocalDate date, @NotNull @Positive @Digits(integer=12,fraction=2) BigDecimal amount) {}

    @GetMapping("/expenses")
    List<Map<String,Object>> expenses(@AuthenticationPrincipal Account user) {
        return db.queryForList("""
            select e.id,e.vehicle_id vehicle,e.category,e.incurred_on::text date,e.amount_mad amount,
                   exists(select from maintenance_records m where m.expense_id=e.id) linked
            from vehicle_expenses e where (?='ADMIN' or e.agency_id=?)
            order by e.incurred_on desc,e.id
            """,user.role(),user.agency());
    }

    @PostMapping("/expenses")
    void add(@AuthenticationPrincipal Account user,@Valid @RequestBody Entry e) {
        if(e.date().isAfter(LocalDate.now(Rentals.MA))) throw new ResponseStatusException(BAD_REQUEST);
        if(db.update("""
            insert into vehicle_expenses(agency_id,vehicle_id,category,incurred_on,amount_mad)
            select agency_id,id,?,?,? from vehicles where id=? and (?='ADMIN' or agency_id=?)
            """,e.category(),e.date(),e.amount(),e.vehicle(),user.role(),user.agency())!=1)
            throw new ResponseStatusException(NOT_FOUND);
    }

    @PostMapping("/expenses/{id}/remove")
    void remove(@AuthenticationPrincipal Account user,@PathVariable UUID id) {
        if(db.update("""
            delete from vehicle_expenses where id=? and (?='ADMIN' or agency_id=?)
            and not exists(select from maintenance_records where expense_id=?)
            """,id,user.role(),user.agency(),id)!=1) throw new ResponseStatusException(NOT_FOUND);
    }

    @GetMapping("/activity")
    List<Map<String,Object>> activity(@AuthenticationPrincipal Account user) {
        // Calendar dates, without customer identities. Actual handovers take precedence.
        return db.queryForList("""
            select r.vehicle_id vehicle,r.kind,r.status,
              (coalesce(i.inspected_at,r.starts_at) at time zone 'Africa/Casablanca')::date::text start,
              case when isfinite(r.ends_at) then
                (coalesce(t.returned_at,r.ends_at) at time zone 'Africa/Casablanca')::date::text end finish
            from reservations r
            left join rental_contracts c on c.reservation_id=r.id
            left join vehicle_inspections i on i.contract_id=c.id and i.stage='PICKUP'
            left join vehicle_returns t on t.contract_id=c.id
            where (?='ADMIN' or r.agency_id=?) and r.status in ('CONFIRMED','ACTIVE','COMPLETED')
            and r.ends_at>=?
            """,user.role(),user.agency(),Rentals.midnight(LocalDate.now(Rentals.MA).minusYears(1)));
    }

    record Rate(@NotNull @Positive BigDecimal previous,
                @NotNull @Positive @Digits(integer=9,fraction=2) BigDecimal rate) {}
    @PostMapping("/rates/{id}")
    void rate(@AuthenticationPrincipal Account user,@PathVariable UUID id,@Valid @RequestBody Rate rate) {
        if(db.update("""
            update vehicles set daily_rate_mad=? where id=? and active and daily_rate_mad=?
              and (?='ADMIN' or agency_id=?)
            """,rate.rate(),id,rate.previous(),user.role(),user.agency())!=1)
            throw new ResponseStatusException(CONFLICT);
    }

    @GetMapping("/performance")
    List<Map<String,Object>> performance(@AuthenticationPrincipal Account user) {
        LocalDate today=LocalDate.now(Rentals.MA);
        LocalDate start=today.minusYears(1).plusDays(1);
        return db.queryForList("""
            select v.id,?::date::text since,
              (select count(*) from vehicle_expenses e where e.vehicle_id=v.id
                and e.incurred_on between ? and ?) expense_count,
              coalesce((select sum(p.amount_mad) from payments p join rental_contracts c on p.contract_id=c.id
                join reservations r on c.reservation_id=r.id where r.vehicle_id=v.id and p.status='PAID'
                and p.method is distinct from 'DEMO' and p.created_at>=? and p.created_at<?),0) paid,
              coalesce((select sum(amount_mad) from vehicle_expenses e where e.vehicle_id=v.id
                and e.incurred_on between ? and ?),0) costs
            from vehicles v where (?='ADMIN' or v.agency_id=?)
            """,start,start,today,Rentals.midnight(start),Rentals.midnight(today.plusDays(1)),start,today,user.role(),user.agency());
    }
}
