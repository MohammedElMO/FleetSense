package com.fleetsense;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.dao.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import com.fleetsense.Security.Account;

@RestController
@RequestMapping("/api")
class Rentals {
    final JdbcTemplate db;
    Rentals(JdbcTemplate db) { this.db=db; }
    static final ZoneId MA=ZoneId.of("Africa/Casablanca");

    UUID scope(Account u,UUID agency) {
        if(u.role().equals("ADMIN") && agency!=null) return agency;
        if(u.role().equals("AGENCY")) return u.agency();
        throw new ResponseStatusException(FORBIDDEN);
    }
    static void checkDates(LocalDate start,LocalDate end) {
        if(start==null || end==null || start.isBefore(LocalDate.now(MA)) || !end.isAfter(start)
            || end.isAfter(start.plusDays(365))) throw new ResponseStatusException(BAD_REQUEST);
    }
    static OffsetDateTime midnight(LocalDate date) { return date.atStartOfDay(MA).toOffsetDateTime(); }

    @GetMapping("/public/vehicles")
    List<Map<String,Object>> showroom(@RequestParam(required=false) LocalDate start,
                                      @RequestParam(required=false) LocalDate end) {
        return vehicles(new Account(null,"","","CUSTOMER",null),start,end);
    }

    @GetMapping("/vehicles")
    List<Map<String,Object>> vehicles(@AuthenticationPrincipal Account u,
            @RequestParam(required=false) LocalDate start,@RequestParam(required=false) LocalDate end) {
        return inventory(u,start,end,null).items();
    }

    record Page(List<Map<String,Object>> items,long total,BigDecimal minimum) {}

    @GetMapping("/public/catalog")
    Page catalog(@RequestParam(required=false) LocalDate start,@RequestParam(required=false) LocalDate end,
                 @RequestParam Map<String,String> filters){
        return inventory(new Account(null,"","","CUSTOMER",null),start,end,filters);
    }

    @GetMapping("/customer/selection")
    Page selections(@AuthenticationPrincipal Account u,@RequestParam(required=false) LocalDate start,
                    @RequestParam(required=false) LocalDate end,@RequestParam Map<String,String> filters){
        CustomerJourney.customer(u);
        return inventory(u,start,end,filters);
    }

    @GetMapping("/manage/simulation")
    Page simulation(@AuthenticationPrincipal Account u,@RequestParam(required=false) LocalDate start,
                    @RequestParam(required=false) LocalDate end,@RequestParam Map<String,String> filters){
        return inventory(u,start,end,filters);
    }

    @GetMapping("/manage/simulation/summary")
    List<Map<String,Object>> summary(@AuthenticationPrincipal Account u){
        return db.queryForList("""
            select b.city,count(*) total,count(*) filter(where v.active) active,
            count(*) filter(where simulation_rate='model') modeled,
            count(*) filter(where simulation_rate='near') approximate,
            count(*) filter(where simulation_rate='median') fallback,
            round(avg(daily_rate_mad)) average from vehicles v join branches b on v.branch_id=b.id
            where v.simulation_listing is not null and (? or v.agency_id=?) group by b.city order by b.city
            """,u.role().equals("ADMIN"),u.agency());
    }

    @GetMapping("/public/catalog/options")
    Map<String,List<String>> options(){
        var result=new HashMap<String,List<String>>();
        db.query("""
            select distinct b.city,br.name brand,a.name agency,v.fuel,v.gearbox,c.name category
            from vehicles v join branches b on b.id=v.branch_id join agencies a on a.id=v.agency_id
            join vehicle_models m on m.id=v.model_id join vehicle_brands br on br.id=m.brand_id
            left join vehicle_categories c on c.id=v.category_id where a.approved and v.active
            """, (org.springframework.jdbc.core.RowCallbackHandler) rs->{
                for(String k:List.of("city","brand","agency","fuel","gearbox","category")){
                    String value=rs.getString(k);
                    var values=result.computeIfAbsent(k,x->new ArrayList<>());
                    if(value!=null&&!values.contains(value))values.add(value);
                }
            });
        result.values().forEach(Collections::sort);
        return result;
    }

    Map<String,List<String>> searchTerms(){
        var values=new HashMap<String,List<String>>();
        for(String key:List.of("brand","model","city","category")){
            String query=switch(key){
                case "brand" -> "select distinct name from vehicle_brands";
                case "model" -> "select distinct name from vehicle_models";
                case "city" -> "select distinct b.city from branches b join agencies a on a.id=b.agency_id where a.approved";
                default -> "select distinct name from vehicle_categories";
            };
            values.put(key,db.queryForList(query,String.class));
        }
        return values;
    }

    List<Map<String,Object>> bookingCounts(Account u){
        return db.queryForList("select status,count(*) total from reservations where kind='RENTAL' and (? or agency_id=?) group by status order by status",
            u.role().equals("ADMIN"),u.agency());
    }

    private Page inventory(Account u, LocalDate start, LocalDate end, Map<String,String> filters){
        boolean customer=u.role().equals("CUSTOMER");
        String sql="""
            select v.id,v.agency_id,a.name agency,b.city,b.latitude,b.longitude,br.name brand,m.name model,v.model_year,
            (select round(avg(w.stars),1) from reviews w join reservations rr on rr.id=w.reservation_id
              where rr.vehicle_id=v.id and rr.status='COMPLETED') rating,
            (select i.id from vehicle_images i where i.vehicle_id=v.id and i.position=0 and i.jpeg is not null) photo,
            coalesce((select string_agg(i.position||':'||i.id,',' order by i.position)
              from vehicle_images i where i.vehicle_id=v.id and i.jpeg is not null),'') photos,
            (select name from vehicle_categories where id=v.category_id) category,v.seats,v.doors,
            case when not v.active then 'Archived'
              when exists(select from reservations r where r.vehicle_id=v.id and r.kind='MAINTENANCE'
                and r.status in ('PENDING','CONFIRMED','ACTIVE') and now()>=starts_at and now()<ends_at) then 'Maintenance'
              when exists(select from reservations r where r.vehicle_id=v.id and r.kind='RENTAL'
                and r.status='ACTIVE') then 'Rented'
              when exists(select from reservations r where r.vehicle_id=v.id and r.status in ('PENDING','CONFIRMED')
                and now()>=starts_at and now()<ends_at) then 'Reserved'
              else 'Available' end status,
            v.mileage_km,v.gearbox,v.fuel,v.daily_rate_mad,v.active,v.simulation_rate,v.rate_city,v.rate_year
            """+(customer?"":",v.registration,v.fiscal_hp,v.purchase_mad,v.purchase_date::text purchase_date")+"""
             from vehicles v join vehicle_models m on m.id=v.model_id join vehicle_brands br on br.id=m.brand_id
             join branches b on b.id=v.branch_id join agencies a on a.id=v.agency_id left join vehicle_categories cat on cat.id=v.category_id where a.approved
            """;
        var args=new ArrayList<Object>();
        if(customer) sql+=" and v.active and not exists(select from reservations r where r.vehicle_id=v.id and r.kind='MAINTENANCE' and r.status='ACTIVE' and now()>=starts_at and now()<ends_at)";
        if(u.role().equals("AGENCY")) { sql+=" and v.agency_id=?"; args.add(u.agency()); }
        if(start!=null || end!=null) {
            checkDates(start,end);
            sql+="""
                 and v.active and not exists(select from reservations r where r.vehicle_id=v.id
                 and status in ('PENDING','CONFIRMED','ACTIVE') and starts_at<? and ends_at>?)
                """;
            args.add(midnight(end)); args.add(midnight(start));
        }
        if(filters==null){
            sql+=" and v.simulation_listing is null order by br.name,m.name,v.id";
            return new Page(db.queryForList(sql,args.toArray()),0,null);
        }
        if(!customer)sql+=" and v.simulation_listing is not null";
        var columns=Map.of("city","lower(b.city)=lower(?)","brand","br.name=?","category","cat.name=?",
            "agency","a.name=?","fuel","v.fuel=?","gearbox","v.gearbox=?","id","v.id::text=?");
        for(var entry:columns.entrySet()){
            String value=filters.get(entry.getKey());
            if(value!=null&&!value.isBlank()){
                sql+=" and "+entry.getValue();
                args.add(value);
            }
        }
        String query=filters.getOrDefault("q","").strip();
        if(query.length()>120)throw new ResponseStatusException(BAD_REQUEST);
        if(!query.isEmpty()){
            sql+=" and strpos(lower(replace(br.name||' '||m.name||' '||a.name||' '||b.city"+
                (customer?"":"||' '||v.registration")+",'_',' ')),lower(?))>0";
            args.add(query);
        }
        int page;
        try{
            page=Integer.parseInt(filters.getOrDefault("page","0"));
            if(page<0||page>100000)throw new NumberFormatException();
            for(String field:List.of("price","seats")){
                String value=filters.getOrDefault(field,"");
                if(!value.isBlank()){
                    if(!value.matches("[0-9]{1,10}(\\.[0-9]{1,2})?"))throw new NumberFormatException();
                    sql+=field.equals("price")?" and v.daily_rate_mad<=?":" and v.seats>=?";
                    args.add(new BigDecimal(value));
                }
            }
        }catch(NumberFormatException ex){throw new ResponseStatusException(BAD_REQUEST);}
        String preference=null;
        if(customer && u.id()!=null){
            if("favorites".equals(filters.get("view"))){
                sql+=" and exists(select from favorite_vehicles f where f.user_id=? and f.vehicle_id=v.id)";
                args.add(u.id());
            }else{
                var history=db.queryForList("""
                    select v.model_id,m.brand_id,v.category_id,v.gearbox,v.daily_rate_mad
                    from reservations r join customer_profiles p on r.customer_id=p.id
                    join vehicles v on v.id=r.vehicle_id join vehicle_models m on m.id=v.model_id
                    where p.user_id=? and r.status='COMPLETED' order by r.ends_at desc limit 1
                    """,u.id());
                if(history.isEmpty())return new Page(List.of(),0,null);
                var last=history.getFirst();
                preference="(case when m.brand_id=? then 3 else 0 end + case when v.category_id=? then 3 else 0 end"
                    +" + case when v.gearbox=? then 2 else 0 end + case when v.model_id=? then 1 else 0 end) desc,"
                    +"abs(v.daily_rate_mad-?)";
                var ranking=Arrays.asList(last.get("brand_id"),last.get("category_id"),
                   last.get("gearbox"),last.get("model_id"),last.get("daily_rate_mad"));
                var stats=db.queryForMap("select count(*) n,min(v.daily_rate_mad) price"+sql.substring(sql.indexOf(" from vehicles v join")),args.toArray());
                args.addAll(ranking);
                var picks=db.queryForList(sql+" order by "+preference+",v.id limit 3",args.toArray());
                return new Page(picks,((Number)stats.get("n")).longValue(),(BigDecimal)stats.get("price"));
            }
        }
        String from=sql.substring(sql.indexOf(" from vehicles v join"));
        var stats=db.queryForMap("select count(*) n,min(v.daily_rate_mad) price"+from,args.toArray());
        String order=switch(filters.getOrDefault("sort","")){
            case "recent" -> "v.model_year desc,v.daily_rate_mad";
            case "price" -> "v.daily_rate_mad";
            default -> customer?"row_number() over(partition by v.model_id order by v.daily_rate_mad,v.id),v.daily_rate_mad":"br.name,m.name";
        };
        args.add(page*12);
        // Scope and rank IDs before fetching photos, reviews and current status.
        // Ordinality keeps the original order even for the per-model window ranking.
        String projection=sql.substring(0,sql.indexOf(" where a.approved"));
        String pageSql="with picked as (select * from unnest(array(select v.id"+from+
            " order by "+order+",v.id limit 12 offset ?)) with ordinality as page(id,pos)) "+
            projection+" join picked on picked.id=v.id order by picked.pos";
        var items=db.queryForList(pageSql,args.toArray());
        return new Page(items,((Number)stats.get("n")).longValue(),(BigDecimal)stats.get("price"));
    }

    record Car(UUID agency_id,@NotBlank @Size(max=60) String brand,@NotBlank @Size(max=80) String model,
        @NotBlank @Pattern(regexp="[1-9][0-9]{0,4}-[A-Za-zء-غف-ي]-[1-9][0-9]?") String registration,
        @Min(1900) @Max(2200) int model_year, @Min(0) int mileage_km, @Min(1) @Max(60) Integer fiscal_hp,
        @NotNull @Pattern(regexp="Diesel|Electrique|Hybrid|LPG|Petrol") String fuel,
        @NotNull @Pattern(regexp="Automatic|Manual") String gearbox,
        @NotNull @Pattern(regexp="Economy|Compact|Sedan|SUV|Luxury|Van|Pickup|Other") String category,
        @NotNull @Min(1) @Max(20) Integer seats,@NotNull @Min(1) @Max(8) Integer doors,
        @Positive @Digits(integer=12,fraction=2) BigDecimal purchase_mad,LocalDate purchase_date,
        @NotNull @Positive @Digits(integer=9,fraction=2) BigDecimal daily_rate_mad) {}

    @Transactional @PostMapping({"/manage/vehicles","/manage/vehicles/{id}"})
    UUID save(@AuthenticationPrincipal Account u,@PathVariable(required=false) UUID id,@Valid @RequestBody Car c) {
        UUID agency=scope(u,c.agency_id);
        if(c.purchase_date!=null && c.purchase_date.isAfter(LocalDate.now(MA)))
            throw new ResponseStatusException(BAD_REQUEST);
        var branches=db.queryForList("""
            select b.id from branches b join agencies a on a.id=b.agency_id
            where a.approved and a.id=? order by b.name limit 1
            """,UUID.class,agency);
        if(branches.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        UUID brand=db.queryForObject("""
            insert into vehicle_brands(name) values(?) on conflict(name) do update set name=excluded.name returning id
            """,UUID.class,c.brand.trim());
        UUID model=db.queryForObject("""
            insert into vehicle_models(brand_id,name) values(?,?) on conflict(brand_id,name)
            do update set name=excluded.name returning id
            """,UUID.class,brand,c.model.trim());
        if(id==null) id=db.queryForObject("""
            insert into vehicles(agency_id,branch_id,model_id,registration,model_year,mileage_km,fuel,gearbox,daily_rate_mad)
            values(?,?,?,?,?,?,?,?,?) returning id
            """,UUID.class,agency,branches.getFirst(),model,c.registration.trim(),c.model_year,c.mileage_km,c.fuel,c.gearbox,c.daily_rate_mad);
        else if(db.update("""
            update vehicles set model_id=?,registration=?,model_year=?,mileage_km=?,fuel=?,gearbox=?,daily_rate_mad=?,simulation_rate=case when simulation_listing is not null then 'manual' end
            where id=? and agency_id=?
            """,model,c.registration.trim(),c.model_year,c.mileage_km,c.fuel,c.gearbox,c.daily_rate_mad,id,agency)==0)
            throw new ResponseStatusException(NOT_FOUND);
        db.update("""
            update vehicles set seats=?,doors=?,purchase_mad=?,purchase_date=?,
            fiscal_hp=?,category_id=(select id from vehicle_categories where name=?) where id=? and agency_id=?
            """,c.seats,c.doors,c.purchase_mad,c.purchase_date,c.fiscal_hp,c.category,id,agency);
        return id;
    }

    @GetMapping("/manage/cities")
    List<Map<String,Object>> cities(@AuthenticationPrincipal Account u) {
        return db.queryForList("""
            select distinct on (b.agency_id) b.agency_id,b.city from branches b
            join agencies a on a.id=b.agency_id where a.approved and (?='ADMIN' or b.agency_id=?)
            order by b.agency_id,b.name
            """,u.role(),u.agency());
    }

    @Transactional @PostMapping("/manage/vehicles/{id}/maintenance")
    void maintenance(@AuthenticationPrincipal Account u,@PathVariable UUID id,@RequestParam boolean start) {
        var v=lock(u,id);
        if(!(boolean)v.get("active")) throw new ResponseStatusException(CONFLICT);
        if(start) {
            if(db.queryForObject("select exists(select from reservations where vehicle_id=? and status='ACTIVE')",
                    Boolean.class,id)) throw new ResponseStatusException(CONFLICT);
            // The exclusion constraint also blocks starting maintenance over a future booking.
            db.update("""
                insert into reservations(agency_id,vehicle_id,kind,status,starts_at,ends_at)
                values(?,?,'MAINTENANCE','ACTIVE',clock_timestamp(),'infinity')
                """,v.get("agency_id"),id);
        } else if(db.update("""
            update reservations set ends_at=clock_timestamp(),status='COMPLETED'
            where vehicle_id=? and kind='MAINTENANCE' and status='ACTIVE' and ends_at='infinity'
            """,id)==0) throw new ResponseStatusException(CONFLICT);
    }

    Map<String,Object> lock(Account u,UUID id) {
        var rows=db.queryForList("""
            select v.* from vehicles v join agencies a on a.id=v.agency_id where v.id=? and a.approved for update of v
            """,id);
        if(rows.isEmpty() || (u.agency()!=null && !u.agency().equals(rows.getFirst().get("agency_id"))))
            throw new ResponseStatusException(NOT_FOUND);
        return rows.getFirst();
    }

    @Transactional @PostMapping("/manage/vehicles/{id}/toggle")
    void toggle(@AuthenticationPrincipal Account u,@PathVariable UUID id) {
        var v=lock(u,id);
        if((boolean)v.get("active") && db.queryForObject("""
            select exists(select from reservations where vehicle_id=? and status in ('PENDING','CONFIRMED','ACTIVE')
            and (ends_at>now() or status='ACTIVE'))
            """,Boolean.class,id)) throw new ResponseStatusException(CONFLICT);
        db.update("update vehicles set active=not active where id=?",id);
    }

    record Booking(@NotNull UUID vehicle,LocalDate start,LocalDate end,String email,@NotNull BigDecimal rate) {}
    @Transactional @PostMapping("/reservations")
    UUID book(@AuthenticationPrincipal Account u,@Valid @RequestBody Booking b) {
        checkDates(b.start,b.end);
        var v=lock(u,b.vehicle);
        BigDecimal rate=(BigDecimal)v.get("daily_rate_mad");
        if(!(boolean)v.get("active") || rate.compareTo(b.rate)!=0) throw new ResponseStatusException(CONFLICT);
        Object agency=v.get("agency_id");
        var profiles=db.queryForList("""
            insert into customer_profiles(agency_id,user_id,full_name)
            select ?,u.id,u.display_name from users u join user_roles r on r.user_id=u.id
            where u.enabled and r.role_code='CUSTOMER' and lower(u.email)=lower(?)
            on conflict(agency_id,user_id) do update set full_name=excluded.full_name returning id
            """,UUID.class,agency,u.role().equals("CUSTOMER")?u.email():b.email);
        if(profiles.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
        return db.queryForObject("""
            insert into reservations(agency_id,vehicle_id,customer_id,starts_at,ends_at,quoted_mad,status)
            values(?,?,?,?,?,?,?) returning id
            """,UUID.class,agency,b.vehicle,profiles.getFirst(),midnight(b.start),midnight(b.end),
            rate.multiply(BigDecimal.valueOf(ChronoUnit.DAYS.between(b.start,b.end))),
            u.role().equals("CUSTOMER")?"PENDING":"CONFIRMED");
    }

    @GetMapping("/reservations")
    List<Map<String,Object>> bookings(@AuthenticationPrincipal Account u) {
        String sql="""
            select r.id,r.status,r.quoted_mad,v.daily_rate_mad,r.extension_of,
            r.proposed_start::text,r.proposed_end::text,r.proposed_total,c.signed_at is not null as signed,
            exists(select from reservations ext where ext.extension_of=r.id and ext.status in ('PENDING','CONFIRMED','ACTIVE')) as extended,
            review.stars,review.comment,v.mileage_km,
            coalesce(c.deposit_due,0) deposit_due,d.status deposit_status,d.deduction,d.reason,
            pay.method,pay.status payment_status,
            exists(select from rental_documents where reservation_id=r.id and kind='CIN') cin,
            exists(select from rental_documents where reservation_id=r.id and kind='LICENCE') licence,
            pickup.mileage_km pickup_km,pickup.fuel_percent pickup_fuel,pickup.notes pickup_notes,
            ret.mileage_km return_km,ret.fuel_percent return_fuel,ret.notes return_notes,
            (starts_at at time zone 'Africa/Casablanca')::date::text as start,
            (ends_at at time zone 'Africa/Casablanca')::date::text as finish,p.full_name,
            br.name||' '||m.name as car,a.name agency,v.registration,
            v.id as vehicle_id,br.name brand,m.name model,v.model_year,
            (select name from vehicle_categories where id=v.category_id) category,
            (select i.id from vehicle_images i where i.vehicle_id=v.id and i.jpeg is not null
             order by i.position limit 1) as vehicle_image
            from reservations r join customer_profiles p on p.id=r.customer_id join vehicles v on v.id=r.vehicle_id
            left join reviews review on review.reservation_id=r.id
            left join rental_contracts c on c.reservation_id=r.id
            left join deposits d on d.contract_id=c.id
            left join payments pay on pay.contract_id=c.id and pay.method is not null
            left join vehicle_inspections pickup on pickup.contract_id=c.id and pickup.stage='PICKUP'
            left join vehicle_inspections ret on ret.contract_id=c.id and ret.stage='RETURN'
            join vehicle_models m on m.id=v.model_id join vehicle_brands br on br.id=m.brand_id
            join agencies a on a.id=r.agency_id where r.kind='RENTAL'
            """;
        String order=" order by r.created_at desc";
        return switch(u.role()) {
            case "ADMIN" -> db.queryForList(sql+order);
            case "AGENCY" -> db.queryForList(sql+" and r.agency_id=?"+order,u.agency());
            default -> db.queryForList(sql+" and p.user_id=?"+order,u.id());
        };
    }

}

@RestControllerAdvice
class Conflicts {
    @ExceptionHandler(DataIntegrityViolationException.class)
    @ResponseStatus(CONFLICT) void conflict() {}
}
