package com.fleetsense;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

class RecommendationsTest {
    private final JdbcTemplate db=mock(JdbcTemplate.class);
    private final Recommendations service=new Recommendations(db,new ObjectMapper());

    @Test void rejectsInvalidCeilingsBeforeQuerying(){
        for (int ceiling : List.of(0,-1)) {
            var error=assertThrows(ResponseStatusException.class,
                ()->service.shortlist(ceiling,"","","",0,100000,false));
            assertEquals(400,error.getStatusCode().value());
        }
        verifyNoInteractions(db);
    }

    @Test void reportsMissingImport(){
        when(db.queryForObject(anyString(),eq(Boolean.class))).thenReturn(false);
        var error=assertThrows(ResponseStatusException.class,
            ()->service.shortlist(200000,"","","",0,120000,false));
        assertEquals(503,error.getStatusCode().value());
    }

    @Test void returnsEvidenceWhenGenerationFails() throws InterruptedException {
        var row=new HashMap<String,Object>(Map.of("listing",7,"price",95000,"reference",100000,
            "km",55000,"typical_km",70000,"samples",9));
        when(db.queryForObject(anyString(),eq(Boolean.class))).thenReturn(true);
        when(db.queryForList(anyString(),any(Object[].class))).thenReturn(List.of(row));
        service.groqKey="";
        service.model="offline";
        service.url="http://127.0.0.1:1";
        var response=service.shortlist(120000,"Renault","Diesel","Manual",2018,100000,false);
        assertEquals(List.of(row),response.get("items"));
        assertFalse(row.containsKey("highlight"));
        verify(db).queryForList(anyString(),eq(2018),eq("Renault"),eq("Diesel"),eq("Diesel"),
            eq("Manual"),eq("Manual"),eq(120000),eq(100000),eq(3));
    }
}
