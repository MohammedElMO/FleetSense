package com.fleetsense;

import com.fleetsense.Security.Account;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;

@Service
class RentalAccess {
    final JdbcTemplate db;
    RentalAccess(JdbcTemplate db) { this.db=db; }

    record Trip(UUID id, UUID agency, UUID vehicle, String status, BigDecimal amount,
                String customer, String office, String car, String pickup, String end,
                boolean future, boolean running, boolean expired, int mileage) {}

    Trip lock(Account user, UUID id) {
        var rows=db.query("""
            select r.*,p.full_name,a.name,br.name||' '||m.name||' / '||v.registration car,
              to_char(starts_at at time zone 'Africa/Casablanca','DD Mon YYYY') pickup,
              to_char(ends_at at time zone 'Africa/Casablanca','DD Mon YYYY') finish,
              starts_at>now() future,now()>=starts_at and now()<ends_at running,now()>=ends_at expired,v.mileage_km
            from reservations r join customer_profiles p on p.id=r.customer_id
            join agencies a on a.id=r.agency_id join vehicles v on v.id=r.vehicle_id
            join vehicle_models m on m.id=v.model_id join vehicle_brands br on br.id=m.brand_id
            where r.id=? and r.kind='RENTAL' and
              (?='ADMIN' or (?='AGENCY' and r.agency_id=?) or (?='CUSTOMER' and p.user_id=?))
            for update of v,r
            """,(rs,i)->new Trip(id,rs.getObject("agency_id",UUID.class),rs.getObject("vehicle_id",UUID.class),
                rs.getString("status"),rs.getBigDecimal("quoted_mad"),rs.getString("full_name"),rs.getString("name"),
                rs.getString("car"),rs.getString("pickup"),rs.getString("finish"),rs.getBoolean("future"),
                rs.getBoolean("running"),rs.getBoolean("expired"),rs.getInt("mileage_km")),
            id,user.role(),user.role(),user.agency(),user.role(),user.id());
        if(rows.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        return rows.getFirst();
    }
}

@RestController
@RequestMapping("/api/reservations/{id}")
@Transactional
class RentalFlow {
    private final RentalAccess access;
    private final JdbcTemplate db;
    RentalFlow(RentalAccess access) { this.access=access; this.db=access.db; }
    static void require(boolean ok) { if(!ok) throw new ResponseStatusException(CONFLICT); }
    static boolean customer(Account user) { return user.role().equals("CUSTOMER"); }
    static void staff(Account user) { if(customer(user)) throw new ResponseStatusException(FORBIDDEN); }

    record Contract(UUID id,BigDecimal deposit) {}
    private Contract contract(RentalAccess.Trip t,BigDecimal deposit) {
        require(t.amount()!=null);
        db.update("""
            insert into rental_contracts(agency_id,reservation_id,total_mad,deposit_due)
            values(?,?,?,?) on conflict(reservation_id) do nothing
            """,t.agency(),t.id(),t.amount(),deposit);
        var c=db.queryForObject("select id,deposit_due,pdf is null missing from rental_contracts where reservation_id=?",
            (rs,i)->{
                var result=new Contract(rs.getObject(1,UUID.class),rs.getBigDecimal(2));
                return Map.entry(result,rs.getBoolean(3));
            },t.id());
        if(c.getValue()) db.update("update rental_contracts set pdf=? where id=?",
            ContractPdf.create(t,c.getKey().deposit()),c.getKey().id());
        return c.getKey();
    }

    private void state(UUID id,String status) {
        db.update("update reservations set status=?,proposed_start=null,proposed_end=null,proposed_total=null where id=?",status,id);
        if(Set.of("ACTIVE","COMPLETED","REJECTED","CANCELLED").contains(status))
            db.update("delete from rental_documents where reservation_id=?",id);
    }

    record Approval(@NotNull @PositiveOrZero @Digits(integer=12,fraction=2) BigDecimal deposit) {}
    @PostMapping("/approve")
    void approve(@AuthenticationPrincipal Account user,@PathVariable UUID id,@Valid @RequestBody Approval body) {
        staff(user);
        var t=access.lock(user,id);
        require(t.status().equals("PENDING")&&!t.expired());
        contract(t,body.deposit());
        state(id,"CONFIRMED");
    }
    @PostMapping("/reject")
    void reject(@AuthenticationPrincipal Account user,@PathVariable UUID id) {
        staff(user);
        require(access.lock(user,id).status().equals("PENDING"));
        state(id,"REJECTED");
    }

    @GetMapping(value="/contract",produces="application/pdf")
    byte[] pdf(@AuthenticationPrincipal Account user,@PathVariable UUID id) {
        var t=access.lock(user,id);
        require(Set.of("CONFIRMED","ACTIVE","COMPLETED").contains(t.status()));
        return db.queryForObject("select pdf from rental_contracts where id=?",byte[].class,contract(t,BigDecimal.ZERO).id());
    }

    record Payment(@NotNull @Pattern(regexp="DEMO|CASH|TRANSFER") String method) {}
    @PostMapping("/pay")
    void payment(@AuthenticationPrincipal Account user,@PathVariable UUID id,@Valid @RequestBody Payment body) {
        boolean demo=body.method().equals("DEMO");
        if(customer(user)!=demo) throw new ResponseStatusException(FORBIDDEN);
        var t=access.lock(user,id);
        require(t.status().equals("CONFIRMED")&&!t.expired());
        require(!db.queryForObject("select proposed_start is not null from reservations where id=?",Boolean.class,id));
        var c=contract(t,BigDecimal.ZERO);
        require(!db.queryForObject("select exists(select from payments where contract_id=? and status='PAID')",Boolean.class,c.id()));
        db.update("""
            insert into payments(contract_id,agency_id,amount_mad,reference,status,method)
            values(?,?,?,?,'PAID',?)
            """,c.id(),t.agency(),t.amount(),"rental-"+id,body.method());
    }

    @PostMapping("/CANCELLED")
    void cancel(@AuthenticationPrincipal Account user,@PathVariable UUID id,
                @RequestParam(defaultValue="false") boolean refundRecorded) {
        var t=access.lock(user,id);
        require(Set.of("PENDING","CONFIRMED").contains(t.status())&&(!customer(user)||t.future()||t.status().equals("PENDING")));
        require(!db.queryForObject("select exists(select from reservations where extension_of=? and status in ('PENDING','CONFIRMED','ACTIVE'))",Boolean.class,id));
        boolean real=db.queryForObject("""
            select exists(select from payments p join rental_contracts c on c.id=p.contract_id
             where c.reservation_id=? and p.status='PAID' and p.method is distinct from 'DEMO')
            """,Boolean.class,id);
        require(!real||(!customer(user)&&refundRecorded));
        db.update("""
            update payments p set status='REFUNDED' from rental_contracts c
            where c.id=p.contract_id and c.reservation_id=? and p.status='PAID'
            """,id);
        state(id,"CANCELLED");
    }

    record Inspection(@NotNull @PositiveOrZero Integer mileage,@NotNull @Min(0) @Max(100) Integer fuel,
                      @NotBlank @Size(max=700) String condition,boolean depositReceived,
                      @PositiveOrZero @Digits(integer=12,fraction=2) BigDecimal deduction,
                      @Size(max=400) String reason) {}
    @PostMapping("/{stage:ACTIVE|COMPLETED}")
    void inspect(@AuthenticationPrincipal Account user,@PathVariable UUID id,@PathVariable String stage,
                 @Valid @RequestBody Inspection body) {
        staff(user);
        var t=access.lock(user,id);
        boolean pickup=stage.equals("ACTIVE");
        require(pickup?t.status().equals("CONFIRMED")&&t.running():t.status().equals("ACTIVE"));
        var c=contract(t,BigDecimal.ZERO);
        require(body.mileage()>=t.mileage());
        if(pickup) {
            require(db.queryForObject("select exists(select from payments where contract_id=? and status='PAID')",Boolean.class,c.id()));
            require(!db.queryForObject("select exists(select from reservations where vehicle_id=? and status='ACTIVE')",
                Boolean.class,t.vehicle()));
            if(c.deposit().signum()>0) {
                require(body.depositReceived());
                db.update("insert into deposits(contract_id,agency_id,amount_mad,status) values(?,?,?,'HELD')",
                    c.id(),t.agency(),c.deposit());
            }
        } else {
            var amount=body.deduction()==null?BigDecimal.ZERO:body.deduction();
            require(amount.compareTo(c.deposit())<=0);
            require(amount.signum()==0||body.reason()!=null&&!body.reason().isBlank());
            require(!db.queryForObject("select exists(select from vehicle_inspections where contract_id=? and stage='PICKUP' and mileage_km>?)",
                Boolean.class,c.id(),body.mileage()));
            if(c.deposit().signum()>0) require(db.update("""
                update deposits set deduction=?,reason=?,status=?,settled_at=now() where contract_id=? and status='HELD'
                """,amount,body.reason(),amount.signum()>0?"RETAINED":"RELEASED",c.id())==1);
            db.update("""
                insert into vehicle_returns(contract_id,agency_id,returned_at,mileage_km,notes) values(?,?,now(),?,?)
                """,c.id(),t.agency(),body.mileage(),body.condition());
        }
        db.update("""
            insert into vehicle_inspections(contract_id,agency_id,stage,mileage_km,fuel_percent,notes) values(?,?,?,?,?,?)
            """,c.id(),t.agency(),pickup?"PICKUP":"RETURN",body.mileage(),body.fuel(),body.condition());
        db.update("update vehicles set mileage_km=? where id=?",body.mileage(),t.vehicle());
        state(id,stage);
    }
}
