package com.sola.common.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenAPIConfig {

    @Bean
    public OpenAPI solaOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Sola API")
                        .version("v1")
                        .description("REST API for Sola — Radio, Podcast & Focus Soundscape."));
    }
}
