package com.fleetsense;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.*;
import java.sql.DriverManager;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
class GuidanceIndex {
    private final ObjectMapper mapper;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    @Value("${VECTOR_URL:}") String database;
    @Value("${DB_PASSWORD:}") String password;
    @Value("${EMBEDDING_URL:}") String endpoint;
    GuidanceIndex(ObjectMapper mapper){this.mapper=mapper;}

    // Only curated snippets enter the disposable vector database. Queries stay in memory.
    private List<String> embed(List<String> texts) throws Exception {
        var req=HttpRequest.newBuilder(URI.create(endpoint)).timeout(Duration.ofSeconds(12))
            .header("Content-Type","application/json")
            .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(Map.of("inputs",texts,"truncate",true)))).build();
        var r=http.send(req,HttpResponse.BodyHandlers.ofString());
        if(r.statusCode()!=200)throw new java.io.IOException();
        var vectors=mapper.readTree(r.body());
        if(vectors.size()!=texts.size())throw new java.io.IOException();
        var out=new ArrayList<String>();
        for(var vector:vectors){
            if(vector.size()!=384)throw new java.io.IOException();
            out.add(vector.toString());
        }
        return out;
    }

    Map<String,Double> find(String question,Map<String,String> texts){
        if(database.isBlank()||endpoint.isBlank())return Map.of();
        try(var db=DriverManager.getConnection(database,"postgres",password);var s=db.createStatement()){
            s.execute("create extension if not exists vector");
            s.execute("create table if not exists guidance(id text primary key, body text not null, features vector(384))");
            var missing=new LinkedHashMap<>(texts);
            try(var rows=s.executeQuery("select id,body from guidance")){
                while(rows.next())missing.remove(rows.getString(1),rows.getString(2));
            }
            if(!missing.isEmpty()){
                var features=embed(List.copyOf(missing.values()));
                try(var add=db.prepareStatement("insert into guidance values(?,?,?::vector) on conflict(id) do update set body=excluded.body,features=excluded.features")){
                    int i=0;
                    for(var entry:missing.entrySet()){
                        add.setString(1,entry.getKey());add.setString(2,entry.getValue());add.setString(3,features.get(i++));add.addBatch();
                    }
                    add.executeBatch();
                }
            }
            var scores=new HashMap<String,Double>();
            try(var search=db.prepareStatement("select id,1-(features <=> ?::vector) from guidance where id=any(?)")){
                search.setString(1,embed(List.of(question)).getFirst());
                search.setArray(2,db.createArrayOf("text",texts.keySet().toArray()));
                try(var rows=search.executeQuery()){
                    while(rows.next())scores.put(rows.getString(1),rows.getDouble(2));
                }
            }
            return scores;
        }catch(Exception ex){
            if(ex instanceof InterruptedException)Thread.currentThread().interrupt();
            System.getLogger(getClass().getName()).log(System.Logger.Level.WARNING,"Vector retrieval unavailable: "+ex.getClass().getSimpleName());
            return Map.of();
        }
    }
}
