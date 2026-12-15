package com.fleetsense.ai;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import static org.junit.jupiter.api.Assertions.*;

class AiGatewayTest {
    @Test
    void preservesJsonStatusAndQueryWithoutLeakingCookies() throws Exception {
        var server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/ai/risk/simulate", exchange -> {
            byte[] body = exchange.getRequestBody().readAllBytes();
            boolean valid = "example=1".equals(exchange.getRequestURI().getRawQuery())
                && "POST".equals(exchange.getRequestMethod())
                && exchange.getRequestHeaders().getFirst("Cookie") == null;
            exchange.sendResponseHeaders(valid ? 422 : 500, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        server.start();
        try {
            var gateway = new AiGateway("http://127.0.0.1:" + server.getAddress().getPort());
            var req = new MockHttpServletRequest("POST", "/api/ai/risk/simulate");
            req.setQueryString("example=1");
            req.addHeader("Cookie", "session=demo");
            req.setContent("{\"invalid\":true}".getBytes(StandardCharsets.UTF_8));
            var result = gateway.forward(req);
            assertEquals(422, result.getStatusCode().value());
            assertArrayEquals(req.getContentAsByteArray(), result.getBody());
        } finally {
            server.stop(0);
        }
    }
}
