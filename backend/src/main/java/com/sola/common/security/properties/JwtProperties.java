package com.sola.common.security.properties;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@ConfigurationProperties(prefix = "sola.jwt")
@Component
public class JwtProperties {
    private String secret;
    private long accessExpirationSeconds = 900L;
    private long refreshExpirationDays = 7L;
}
