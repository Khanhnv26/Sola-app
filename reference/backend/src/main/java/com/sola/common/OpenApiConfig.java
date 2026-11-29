package com.sola.common;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI solaOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Sola API (Reference)")
                        .version("v1")
                        .description("Reference REST API for Sola (Stage 0-1: public endpoints for Studio & Discover)."));
    }
}
