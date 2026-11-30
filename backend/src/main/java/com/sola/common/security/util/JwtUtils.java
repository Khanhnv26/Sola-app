package com.sola.common.security.util;


import com.sola.common.security.principal.UserPrincipal;
import com.sola.common.security.properties.JwtProperties;
import com.sola.identity.entity.User;
import com.sola.identity.enums.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

@Service
public class JwtUtils {

    private final JwtProperties jwtProperties;
    private final SecretKey signingKey;

    public JwtUtils(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
        String secret = jwtProperties.getSecret();
        if (secret == null || secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("sola.jwt.secret must be at least 32 bytes long for HS256.");
        }
        this.signingKey = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    }

    public String generateAccessToken(User user) {
        Instant now = Instant.now();
        Instant expiry = now.plusSeconds(jwtProperties.getAccessExpirationSeconds());
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .claim("role", user.getRole().name())
                .claim("displayName", user.getDisplayName())
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(signingKey, Jwts.SIG.HS256)
                .compact();
    }

    public UserPrincipal parsePrincipal(String token) {
        Claims claims = Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();

        UUID userId = UUID.fromString(claims.getSubject());
        String email = claims.get("email", String.class);
        String displayName = claims.get("displayName", String.class);
        String roleName = claims.get("role", String.class);

        if(email == null || roleName == null) {
            throw new IllegalArgumentException("Token is missing required claims.");
        }

        Role role = Role.valueOf(roleName);
        return UserPrincipal.builder()
                .id(userId)
                .email(email)
                .displayName(displayName != null ? displayName : email)
                .role(role)
                .active(true)
                .build();
    }

    public long getAccessTokenExpirationSeconds() {
        return jwtProperties.getAccessExpirationSeconds();
    }
}
