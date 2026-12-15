package com.fleetsense.ai;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AiGateway {
    private final HttpClient client = HttpClient.newBuilder()
        .version(HttpClient.Version.HTTP_1_1)
        .connectTimeout(Duration.ofSeconds(4)).build();
    private final String upstream;

    public AiGateway(@Value("${fleetsense.ai-url}") String upstream) {
        this.upstream = upstream.replaceFirst("/+$", "");
    }

    @RequestMapping(value="/api/ai/**", method={RequestMethod.GET, RequestMethod.POST})
    public ResponseEntity<byte[]> forward(HttpServletRequest request) throws IOException {
        String path = request.getRequestURI();
        if (!path.matches("/api/ai/[A-Za-z0-9/_-]+")) {
            return ResponseEntity.badRequest().build();
        }
        String query = request.getQueryString();
        var call = HttpRequest.newBuilder(URI.create(upstream + path + (query == null ? "" : "?" + query)))
            .timeout(Duration.ofSeconds(60)).header("Accept", "application/json");
        if (request.getMethod().equals("POST")) {
            byte[] body = request.getInputStream().readNBytes(1_048_577);
            if (body.length > 1_048_576) return ResponseEntity.status(413).build();
            call.header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofByteArray(body));
        }
        try {
            var result = client.send(call.build(), HttpResponse.BodyHandlers.ofByteArray());
            return ResponseEntity.status(result.statusCode())
                .contentType(MediaType.APPLICATION_JSON).body(result.body());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            return unavailable();
        } catch (IOException ex) {
            return unavailable();
        }
    }

    private ResponseEntity<byte[]> unavailable() {
        return ResponseEntity.status(502).contentType(MediaType.APPLICATION_JSON)
            .body("""
                {"error":{"code":"ai_unavailable","message":"Prediction service unavailable"}}
                """.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
}
