package com.fleetsense;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fleetsense.Security.Account;
import java.util.*;
import java.net.URI;
import java.net.http.*;
import java.time.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class Insights {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    @Value("${fleetsense.ai-url}") String upstream;
    Insights(JdbcTemplate db,ObjectMapper json){this.db=db;this.json=json;}

    @GetMapping("/manage/fleet-summary")
    List<Map<String,Object>> performance(@AuthenticationPrincipal Account u){
        // Current active fleet only. Count a vehicle once even when it has multiple trips.
        return db.queryForList("""
          with trips as (
            select r.vehicle_id, count(*) filter(where r.status='COMPLETED') completed,
             bool_or(r.status='ACTIVE' and now()>=r.starts_at and now()<r.ends_at) occupied,
             sum((select coalesce(sum(p.amount_mad),0) from rental_contracts c
                  join payments p on p.contract_id=c.id and p.status='PAID'
                  where c.reservation_id=r.id)) collected
            from reservations r where r.kind='RENTAL' and (? or r.agency_id=?) group by r.vehicle_id
          )
          select a.id,a.name agency,b.city,coalesce(cat.name,'—') category,count(*) vehicles,
            count(*) filter(where t.occupied) occupied,round(avg(v.daily_rate_mad)) rate,
            coalesce(sum(t.completed),0) completed,coalesce(sum(t.collected),0) collected
          from vehicles v join agencies a on v.agency_id=a.id join branches b on b.id=v.branch_id
          left join vehicle_categories cat on cat.id=v.category_id left join trips t on t.vehicle_id=v.id
          where v.active and a.approved and v.simulation_listing is null and (? or v.agency_id=?)
          group by a.id,a.name,b.city,cat.name order by collected desc,completed desc,a.name,b.city
          """,u.role().equals("ADMIN"),u.agency(),u.role().equals("ADMIN"),u.agency());
    }

    @GetMapping("/customer/city-guide")
    Map<String,Object> guide(@RequestParam String city){
        var guide=db.queryForMap("""
          select count(*) vehicles,round(avg(v.daily_rate_mad)) rate from vehicles v
          join branches b on b.id=v.branch_id join agencies a on a.id=v.agency_id
          where a.approved and v.active and b.city=? and v.simulation_listing is null
          """,city);
        try{
            var request=HttpRequest.newBuilder(URI.create(upstream.replaceFirst("/+$","")+"/api/ai/demand/forecast"))
                .timeout(Duration.ofSeconds(3)).GET().build();
            var response=http.send(request,HttpResponse.BodyHandlers.ofString());
            if(response.statusCode()!=200)return guide;
            var report=json.readTree(response.body());
            for(var location:report.path("cities")){
                if(!city.equalsIgnoreCase(location.path("city").asText())||
                    location.path("mae").asDouble()>=location.path("flat_mae").asDouble())continue;
                for(var point:location.path("points")){
                    if(point.path("index").asDouble()>((Number)guide.getOrDefault("peak",0)).doubleValue()){
                        guide.put("peak",point.path("index").asDouble());
                        guide.put("month",point.path("month").asInt());
                        guide.put("year",report.path("year").asInt());
                    }
                }
            }
        }catch(InterruptedException e){Thread.currentThread().interrupt();}
        catch(java.io.IOException ignored){ /* Keep observed prices if forecasts are offline. */ }
        return guide;
    }
}
