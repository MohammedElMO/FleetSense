package com.fleetsense;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.security.*;
import java.time.Instant;
import java.util.*;
import javax.crypto.spec.SecretKeySpec;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.ResponseCookie;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
class Security {
    record Account(UUID id, String email, String name, String role, UUID agency) {}
    final JdbcTemplate db;
    final JwtEncoder encoder;
    final JwtDecoder decoder;
    @Value("${COOKIE_SECURE:true}") boolean secure;

    Security(JdbcTemplate db) {
        this.db = db;
        // A restart invalidates access tokens. A valid refresh cookie can reissue them.
        var key = new SecretKeySpec(random(), "HmacSHA256");
        encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        decoder = NimbusJwtDecoder.withSecretKey(key).build();
    }

    static byte[] random() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        return bytes;
    }
    static String token() { return HexFormat.of().formatHex(random()); }
    static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }

    Account account(UUID id) {
        var accounts = db.query("""
            select u.*, coalesce(r.role_code,m.role_code) as role,m.agency_id
            from users u left join user_roles r on r.user_id=u.id
            left join agency_members m on m.user_id=u.id and m.role_code='AGENCY'
            left join agencies a on a.id=m.agency_id
            where u.id=? and u.enabled and (r.role_code is not null or a.approved)
            """, (rs,i) -> new Account(id,rs.getString("email"),rs.getString("display_name"),
                rs.getString("role"),rs.getObject("agency_id",UUID.class)),id);
        return accounts.size()==1 ? accounts.getFirst() : null;
    }

    void cookies(HttpServletResponse res,String access,String refresh) {
        res.addHeader("Set-Cookie",ResponseCookie.from("fs_access",access).httpOnly(true)
            .secure(secure).sameSite("Lax").path("/").maxAge(access.isEmpty()?0:900).build().toString());
        res.addHeader("Set-Cookie",ResponseCookie.from("fs_refresh",refresh).httpOnly(true)
            .secure(secure).sameSite("Strict").path("/api/auth").maxAge(refresh.isEmpty()?0:604800).build().toString());
    }

    Account issue(Account user,HttpServletResponse res) {
        String refresh=token();
        db.update("insert into refresh_tokens(user_id,token_hash,expires_at) values(?,?,now()+interval '7 days')",
            user.id(),hash(refresh));
        var claims=JwtClaimsSet.builder().subject(user.id().toString()).id(hash(refresh))
            .expiresAt(Instant.now().plusSeconds(900)).build();
        cookies(res,encoder.encode(JwtEncoderParameters.from(
            JwsHeader.with(MacAlgorithm.HS256).build(),claims)).getTokenValue(),refresh);
        return user;
    }

    @Bean BCryptPasswordEncoder passwords() { return new BCryptPasswordEncoder(12); }

    @Bean SecurityFilterChain chain(HttpSecurity http) throws Exception {
        return http.sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .csrf(c->c.disable()) // Custom header on every mutation, with no cross-origin grants.
            .addFilterBefore(new OncePerRequestFilter() {
                protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
                    throws IOException, ServletException {
                    if (!req.getMethod().equals("GET") && !"1".equals(req.getHeader("X-FleetSense"))) {
                        res.setStatus(403); return;
                    }
                    if (req.getCookies()!=null) for (Cookie cookie:req.getCookies()) {
                        if (!cookie.getName().equals("fs_access") || cookie.getValue().isBlank()) continue;
                        try {
                            var jwt=decoder.decode(cookie.getValue());
                            UUID id=UUID.fromString(jwt.getSubject());
                            if (!jwt.getExpiresAt().isAfter(Instant.now()) || !db.queryForObject("""
                                select exists(select from refresh_tokens where user_id=? and token_hash=?
                                and revoked_at is null and expires_at>now())
                                """,Boolean.class,id,jwt.getId())) continue;
                            var account=account(id);
                            if (account!=null) SecurityContextHolder.getContext().setAuthentication(
                                new UsernamePasswordAuthenticationToken(account,null,
                                    List.of(new SimpleGrantedAuthority("ROLE_"+account.role()))));
                        } catch (JwtException ignored) { /* unauthenticated */ }
                    }
                    chain.doFilter(req,res);
                }
            },UsernamePasswordAuthenticationFilter.class)
            .exceptionHandling(e->e.authenticationEntryPoint((q,r,x)->r.setStatus(401)))
            .authorizeHttpRequests(a->a.requestMatchers("/api/health","/api/public/vehicles","/api/public/catalog","/api/public/catalog/options","/api/public/calendar/*","/api/public/photos/*","/api/auth/**","/error").permitAll()
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/ai/**","/api/manage/**").hasAnyRole("ADMIN","AGENCY")
                .anyRequest().authenticated()).build();
    }
}
