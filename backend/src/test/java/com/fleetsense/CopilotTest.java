package com.fleetsense;

import java.util.*;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class CopilotTest {
    private Copilot.Question query(String text,String cap){
        return new Copilot.Question(text,"fr","Rabat",null,null,null,false,Map.of("price",cap),null);
    }
    @Test void handlesMixedLanguageWithoutVectorService() throws Exception {
        var rentals=mock(Rentals.class);
        var index=mock(GuidanceIndex.class);
        var app=new Copilot(rentals,null,index,null);
        when(rentals.catalog(null,null,Map.of("price","399.99","city","Rabat","sort","price")))
            .thenReturn(new Rentals.Page(List.of(),0,null));
        var answer=app.ask(new Security.Account(null,"","","CUSTOMER",null),
            query("hello what are the cars that are mois de 400 dh",""));
        assertEquals("catalog",answer.get("source"));
        assertEquals(new BigDecimal("399.99"),answer.get("maxDaily"));
        assertEquals(0L,answer.get("total"));
    }
    @Test void liveBookingScopeAndRedaction() throws Exception {
        var rentals=mock(Rentals.class);
        var customer=new Security.Account(UUID.randomUUID(),"","","CUSTOMER",null);
        when(rentals.bookings(customer)).thenReturn(List.of(Map.of("status","PENDING","registration","secret")));
        var result=new Copilot(rentals,null,mock(GuidanceIndex.class),null)
            .ask(customer,query("What is the status of my bookings?",""));
        assertEquals("trips",result.get("source"));
        assertEquals(1,result.get("bookingCount"));
        assertFalse(result.toString().contains("secret"));
    }
    @Test void filterCombinations(){
        var opts=Map.of("city",List.of("Rabat"),"brand",List.of("Dacia"),"model",List.of("Logan"));
        var text="Dacia Logan automatique diesel 5 places à Rabat sous 400 dh";
        assertEquals(Map.of("city","Rabat","brand","Dacia","q","Logan","gearbox","Automatic","fuel","Diesel","seats","5"),Copilot.attributes(text,opts));
        assertEquals(new BigDecimal("399.99"),Copilot.ceiling(query("cars under 400","")));
    }
    @Test void groqResolvesDarijaFollowUpBeforeRetrieval() throws Exception {
        var rentals=mock(Rentals.class);
        var ai=mock(Recommendations.class);
        var search="Automatic cars in Casablanca max 400 MAD";
        var previous=List.of("Bghit tomobil automatique f Casa b 400dh");
        var tomorrow=java.time.LocalDate.now(Rentals.MA).plusDays(1);
        when(ai.interpret(eq("demain pour deux jours"),eq(previous),anyList(),eq("fr")))
            .thenReturn(new Recommendations.Interpretation("catalog",search,tomorrow.toString(),
                tomorrow.plusDays(2).toString(),400,0,"Casablanca",""));
        when(ai.cite(anyString(),anyList())).thenReturn(new Recommendations.Citation("catalog","Voici les résultats."));
        when(rentals.catalog(eq(tomorrow),eq(tomorrow.plusDays(2)),anyMap())).thenReturn(new Rentals.Page(List.of(),0,null));
        var q=new Copilot.Question("demain pour deux jours","fr","Rabat",null,null,null,true,Map.of(),previous);
        var answer=new Copilot(rentals,null,mock(GuidanceIndex.class),ai)
            .ask(new Security.Account(UUID.randomUUID(),"","","CUSTOMER",null),q);
        assertEquals(true,answer.get("understood"));
        assertEquals(Map.of("city","Casablanca","gearbox","Automatic","sort","price","price","400"),answer.get("criteria"));
        assertEquals(tomorrow,answer.get("start"));
        assertEquals("catalog",answer.get("source"));
    }
    @Test void respectsTighterFilterAndCurrency(){
        for(var s:List.of("moins de 400 DH","under 400 MAD","أقل من 400 درهم","below 400,00 dhs"))
            assertEquals(new BigDecimal("399.99"),Copilot.ceiling(query(s,"500")));
        assertEquals(new BigDecimal("320"),Copilot.ceiling(query("under 400 MAD","320")));
        assertEquals(new BigDecimal("400.00"),Copilot.ceiling(query("maximum 400 MAD","")));
        assertNull(Copilot.ceiling(query("under 5 seats","")));
    }
}
