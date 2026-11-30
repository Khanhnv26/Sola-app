# Sola Backend — Hướng dẫn Tự Code Chặng 2 (Theo Từng Bài)

Tài liệu này chia **Chặng 2 (Xác thực JWT + Refresh Token Rotation + Đồng bộ Khách `Guest-to-User Sync`)** thành **6 bài nhỏ** để bạn tự code từng bước trong `d:\sola\backend` và đối chiếu trực tiếp.

---

## Tổng quan & Quy ước đã chốt

| Bài | Nội dung chính | Mục tiêu kiểm tra |
| :--- | :--- | :--- |
| **Bài 2.1** | Dependencies Security/JWT, cấu hình `application.properties`, `ErrorCode`, Swagger Bearer | `mvn -q clean test-compile` pass |
| **Bài 2.2** | Tầng dữ liệu `identity`: `User` lifecycle, `RefreshToken`, `UserRepository`, `RefreshTokenRepository` | Khớp `V1__init_schema.sql` (`ddl-auto=validate`) |
| **Bài 2.3** | Hạ tầng Spring Security & JWT (`com.sola.common.security`, CORS, 401/403 JSON) | Public 200, `/api/auth/me` trả 401 JSON |
| **Bài 2.4** | DTO, Service & Controller `/api/auth/**` (Register, Login, Rotation + Reuse Detection, Logout, Me) | Đăng nhập, đăng ký, xoay vòng & chống dùng lại token |
| **Bài 2.5** | Module `playback` & API `POST /api/user/playback/sync-guest` (Smart Merge + chống trùng phiên) | Sync tiến độ Podcast & phiên nghe từ `localStorage` |
| **Bài 2.6** | Kịch bản kiểm thử End-to-End bằng PowerShell / Swagger UI | Pass đủ 8 kịch bản trước khi nối Frontend |

### Các quyết định kiến trúc & quy ước code
- **Token transport:** Trả `accessToken` và `refreshToken` trong JSON body đúng theo API Contract.
- **JWT & Refresh Token Rotation:**
  - `accessToken`: JWT ký `HS256`, thời hạn **15 phút** (`900` giây).
  - `refreshToken`: Chuỗi ngẫu nhiên (`SecureRandom`), lưu bản băm `SHA-256` trong DB (`refresh_tokens`), thời hạn **7 ngày**.
  - **Strict Reuse Detection:** Nếu một `refreshToken` đã bị thu hồi (`revoked_at IS NOT NULL`) bị gửi lại để làm mới, hệ thống lập tức thu hồi **toàn bộ** phiên đang hoạt động của tài khoản đó và trả lỗi `REFRESH_TOKEN_REUSED`.
- **Guest-to-User Sync:**
  - `episodeProgress`: Gộp thông minh — trạng thái `COMPLETED` luôn thắng `IN_PROGRESS`; nếu cùng `IN_PROGRESS` thì giữ bản có `lastPlayedAt` mới hơn; bỏ qua các `episodeId` không tồn tại hoặc không hợp lệ thay vì làm lỗi cả lần đăng nhập.
  - `listening_sessions`: Chống trùng theo `(user_id, started_at, ended_at)`.
- **Quy ước Java trong dự án:**
  - Không thêm `/v1` vào URL (`/api/auth/**`, `/api/user/**`, `/api/public/**`).
  - Toàn bộ thông báo lỗi API (`ErrorCode`, validation, Swagger) viết bằng **tiếng Anh**.
  - Dùng Java class truyền thống với Lombok (`@Getter`, `@Setter`, `@Builder`, `@NoArgsConstructor`, `@AllArgsConstructor`, `@RequiredArgsConstructor`) — **không dùng `record`**, **không dùng `var`**.
  - Các cột `TIMESTAMPTZ` của PostgreSQL ánh xạ sang `OffsetDateTime`.

---

## Bài 2.1 — Dependencies, Cấu hình JWT & Mở rộng `common`

### 1. Mục tiêu bài học
- Cài `spring-boot-starter-security` và `jjwt` (`0.12.6`) vào `backend/pom.xml`.
- Khai báo biến cấu hình JWT trong `application.properties` và `application-prod.properties`.
- Bổ sung mã lỗi xác thực/phân quyền vào `ErrorCode.java`.
- Bật nút **Authorize (Bearer JWT)** trên Swagger UI trong `OpenAPIConfig.java`.

### 2. Danh sách file cần cập nhật
- `backend/pom.xml`
- `backend/src/main/resources/application.properties`
- `backend/src/main/resources/application-prod.properties`
- `backend/src/main/java/com/sola/common/enums/ErrorCode.java`
- `backend/src/main/java/com/sola/common/config/OpenAPIConfig.java`

### 3. Điểm cần chú ý (Pitfalls)
- Ngay khi thêm `spring-boot-starter-security` ở bài này, Spring Boot sẽ tự bật form login mặc định cho mọi endpoint cho tới khi bạn viết xong `SecurityConfig` ở **Bài 2.3**. Đây là hành vi bình thường — ở Bài 2.1 bạn chỉ cần kiểm tra biên dịch (`test-compile`), chưa cần test HTTP.
- `sola.jwt.secret` cho thuật toán `HS256` bắt buộc dài tối thiểu **32 bytes (256 bit)**, nếu ngắn hơn thư viện `jjwt` sẽ ném `WeakKeyException`.
- Trong `application-prod.properties` không đặt secret mặc định (bắt buộc truyền qua biến môi trường `JWT_SECRET`).

### 4. Code đối chiếu đầy đủ

#### `backend/pom.xml`
```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.5.7</version>
        <relativePath/>
    </parent>

    <groupId>com.sola</groupId>
    <artifactId>sola-backend</artifactId>
    <version>0.1.0-SNAPSHOT</version>
    <name>sola-backend</name>
    <description>Sola Backend (Không gian tự code)</description>

    <properties>
        <java.version>21</java.version>
        <springdoc.version>2.8.14</springdoc.version>
        <jjwt.version>0.12.6</jjwt.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-security</artifactId>
        </dependency>

        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-api</artifactId>
            <version>${jjwt.version}</version>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-impl</artifactId>
            <version>${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>io.jsonwebtoken</groupId>
            <artifactId>jjwt-jackson</artifactId>
            <version>${jjwt.version}</version>
            <scope>runtime</scope>
        </dependency>

        <dependency>
            <groupId>org.postgresql</groupId>
            <artifactId>postgresql</artifactId>
            <scope>runtime</scope>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-core</artifactId>
        </dependency>
        <dependency>
            <groupId>org.flywaydb</groupId>
            <artifactId>flyway-database-postgresql</artifactId>
        </dependency>

        <dependency>
            <groupId>org.projectlombok</groupId>
            <artifactId>lombok</artifactId>
            <optional>true</optional>
        </dependency>

        <dependency>
            <groupId>org.springdoc</groupId>
            <artifactId>springdoc-openapi-starter-webmvc-ui</artifactId>
            <version>${springdoc.version}</version>
        </dependency>

        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-test</artifactId>
            <scope>test</scope>
        </dependency>
        <dependency>
            <groupId>org.springframework.security</groupId>
            <artifactId>spring-security-test</artifactId>
            <scope>test</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.apache.maven.plugins</groupId>
                <artifactId>maven-compiler-plugin</artifactId>
                <configuration>
                    <annotationProcessorPaths>
                        <path>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </path>
                    </annotationProcessorPaths>
                </configuration>
            </plugin>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
                <configuration>
                    <excludes>
                        <exclude>
                            <groupId>org.projectlombok</groupId>
                            <artifactId>lombok</artifactId>
                        </exclude>
                    </excludes>
                </configuration>
            </plugin>
        </plugins>
    </build>
</project>
```

#### `backend/src/main/resources/application.properties`
```properties
server.port=8080

spring.application.name=sola-backend
spring.jpa.open-in-view=false
spring.jpa.hibernate.ddl-auto=validate

# Local PostgreSQL connection on port 5432
spring.datasource.url=${DB_URL:jdbc:postgresql://localhost:5432/sola}
spring.datasource.username=${DB_USERNAME:postgres}
spring.datasource.password=${DB_PASSWORD:sa}

logging.level.org.hibernate.SQL=debug
springdoc.swagger-ui.path=/swagger-ui.html
sola.cors.allowed-origins=http://localhost:3000,http://localhost:5173

# JWT & Refresh Token settings
sola.jwt.secret=${JWT_SECRET:sola-dev-secret-key-must-be-at-least-32-bytes-long-2026}
sola.jwt.access-expiration-seconds=${JWT_ACCESS_EXPIRATION_SECONDS:900}
sola.jwt.refresh-expiration-days=${JWT_REFRESH_EXPIRATION_DAYS:7}
```

#### `backend/src/main/resources/application-prod.properties`
```properties
# Append ?sslmode=require in DB_URL when using Neon PostgreSQL
spring.datasource.url=${DB_URL}
spring.datasource.username=${DB_USERNAME}
spring.datasource.password=${DB_PASSWORD}
spring.datasource.hikari.maximum-pool-size=5

sola.jwt.secret=${JWT_SECRET}

logging.level.org.hibernate.SQL=warn
```

#### `backend/src/main/java/com/sola/common/enums/ErrorCode.java`
```java
package com.sola.common.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    SUCCESS(HttpStatus.OK, "OK"),
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Invalid request parameters."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Authentication is required to access this resource."),
    FORBIDDEN(HttpStatus.FORBIDDEN, "You do not have permission to access this resource."),
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "Invalid email or password."),
    ACCOUNT_DISABLED(HttpStatus.FORBIDDEN, "This account has been disabled."),
    EMAIL_ALREADY_EXISTS(HttpStatus.CONFLICT, "An account with this email already exists."),
    REFRESH_TOKEN_INVALID(HttpStatus.UNAUTHORIZED, "Invalid refresh token."),
    REFRESH_TOKEN_EXPIRED(HttpStatus.UNAUTHORIZED, "Refresh token has expired. Please sign in again."),
    REFRESH_TOKEN_REUSED(HttpStatus.UNAUTHORIZED, "Refresh token reuse detected. All sessions have been revoked."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Resource not found."),
    STATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Station not found or is currently hidden."),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error. Please try again later.");

    private final HttpStatus httpStatus;
    private final String defaultMessage;
}
```

#### `backend/src/main/java/com/sola/common/config/OpenAPIConfig.java`
```java
package com.sola.common.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenAPIConfig {

    private static final String SECURITY_SCHEME_NAME = "bearerAuth";

    @Bean
    public OpenAPI solaOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Sola API")
                        .version("1.0")
                        .description("REST API for Sola — Radio, Podcast & Focus Soundscape."))
                .addSecurityItem(new SecurityRequirement().addList(SECURITY_SCHEME_NAME))
                .components(new Components()
                        .addSecuritySchemes(SECURITY_SCHEME_NAME, new SecurityScheme()
                                .name(SECURITY_SCHEME_NAME)
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")));
    }
}
```

### 5. Cách kiểm tra hoàn thành bài
Chạy trong `d:\sola\backend`:
```powershell
mvn -q clean test-compile
```
Kết quả phải trả về **exit code `0`** (tải xong `spring-boot-starter-security` và `jjwt` `0.12.6`, không lỗi biên dịch).

---

## Bài 2.2 — Tầng dữ liệu `identity` (Entity & Repository)

### 1. Mục tiêu bài học
- Hoàn thiện `User` entity để hỗ trợ tạo mới tài khoản khi đăng ký (`@PrePersist` / `@PreUpdate`).
- Tạo `RefreshToken` entity ánh xạ bảng `refresh_tokens` trong `V1__init_schema.sql`.
- Tạo `UserRepository` và `RefreshTokenRepository` phục vụ tra cứu, nạp kèm `user` và thu hồi toàn bộ phiên khi phát hiện token bị dùng lại.

### 2. Danh sách file cần tạo / cập nhật
- Cập nhật: `backend/src/main/java/com/sola/identity/entity/User.java`
- Tạo mới: `backend/src/main/java/com/sola/identity/entity/RefreshToken.java`
- Tạo mới: `backend/src/main/java/com/sola/identity/repository/UserRepository.java`
- Tạo mới: `backend/src/main/java/com/sola/identity/repository/RefreshTokenRepository.java`

### 3. Điểm cần chú ý (Pitfalls)
- Vì `spring.jpa.hibernate.ddl-auto=validate` đang bật, tên cột và kiểu dữ liệu phải khớp tuyệt đối với bảng `refresh_tokens` trong `V1__init_schema.sql`:
  - `token_hash` kiểu `VARCHAR(128) NOT NULL UNIQUE`
  - `expires_at TIMESTAMPTZ NOT NULL`, `revoked_at TIMESTAMPTZ`, `created_at TIMESTAMPTZ NOT NULL`
- Chú ý với field `private boolean isActive;` trên `User`: Lombok tạo getter `isActive()`, setter `setActive(boolean)`, và builder method `.isActive(boolean)`.
- Hàm `revokeAllActiveByUserId` dùng `@Modifying` JPQL update trực tiếp trong DB để tránh phải load hàng chục dòng `RefreshToken` lên RAM rồi save từng dòng.

### 4. Code đối chiếu đầy đủ

#### `backend/src/main/java/com/sola/identity/entity/User.java`
```java
package com.sola.identity.entity;

import com.sola.identity.enums.Role;
import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Setter
@Builder
@Table(name = "users")
@Entity
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "display_name", nullable = false, length = 100)
    private String displayName;

    @Column(nullable = false, length = 20)
    @Enumerated(EnumType.STRING)
    private Role role;

    @Column(name = "is_active", nullable = false)
    private boolean isActive;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        if (this.updatedAt == null) {
            this.updatedAt = now;
        }
        if (this.role == null) {
            this.role = Role.USER;
        }
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = OffsetDateTime.now();
    }
}
```

#### `backend/src/main/java/com/sola/identity/entity/RefreshToken.java`
```java
package com.sola.identity.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "refresh_tokens")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "token_hash", nullable = false, unique = true, length = 128)
    private String tokenHash;

    @Column(name = "expires_at", nullable = false)
    private OffsetDateTime expiresAt;

    @Column(name = "revoked_at")
    private OffsetDateTime revokedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = OffsetDateTime.now();
        }
    }
}
```

#### `backend/src/main/java/com/sola/identity/repository/UserRepository.java`
```java
package com.sola.identity.repository;

import com.sola.identity.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);
}
```

#### `backend/src/main/java/com/sola/identity/repository/RefreshTokenRepository.java`
```java
package com.sola.identity.repository;

import com.sola.identity.entity.RefreshToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

    @Query("select rt from RefreshToken rt join fetch rt.user where rt.tokenHash = :tokenHash")
    Optional<RefreshToken> findByTokenHashWithUser(@Param("tokenHash") String tokenHash);

    @Modifying
    @Query("update RefreshToken rt set rt.revokedAt = :revokedAt where rt.user.id = :userId and rt.revokedAt is null")
    int revokeAllActiveByUserId(@Param("userId") UUID userId, @Param("revokedAt") OffsetDateTime revokedAt);
}
```

### 5. Cách kiểm tra hoàn thành bài
Chạy trong `d:\sola\backend`:
```powershell
mvn -q clean test-compile
```
Nếu chạy thử `mvn spring-boot:run`, Hibernate `ddl-auto=validate` phải khởi động không báo lỗi thiếu bảng hoặc sai kiểu cột trên `users` và `refresh_tokens`.

---

## Bài 2.3 — Hạ tầng Spring Security & JWT (`com.sola.common.security`)

### 1. Mục tiêu bài học
- Đọc cấu hình JWT type-safe qua `JwtProperties`.
- Tạo tiện ích sinh Refresh Token ngẫu nhiên và băm SHA-256 (`TokenHashUtil`).
- Xây dựng `UserPrincipal`, `JwtService` (`jjwt 0.12.6`), `JwtAuthenticationFilter`.
- Tùy biến `RestAuthenticationEntryPoint` (401) và `RestAccessDeniedHandler` (403) để trả JSON chuẩn `ApiResponse` thay vì trang lỗi mặc định của Spring.
- Cấu hình `SecurityConfig` + `CorsConfigurationSource` trong `WebCorsConfig`.

### 2. Danh sách file cần tạo / cập nhật
- Tạo mới: `backend/src/main/java/com/sola/common/security/JwtProperties.java`
- Tạo mới: `backend/src/main/java/com/sola/common/security/TokenHashUtil.java`
- Tạo mới: `backend/src/main/java/com/sola/common/security/UserPrincipal.java`
- Tạo mới: `backend/src/main/java/com/sola/common/security/JwtService.java`
- Tạo mới: `backend/src/main/java/com/sola/common/security/JwtAuthenticationFilter.java`
- Tạo mới: `backend/src/main/java/com/sola/common/security/RestAuthenticationEntryPoint.java`
- Tạo mới: `backend/src/main/java/com/sola/common/security/RestAccessDeniedHandler.java`
- Tạo mới: `backend/src/main/java/com/sola/common/security/SecurityConfig.java`
- Cập nhật: `backend/src/main/java/com/sola/common/config/WebCorsConfig.java`

### 3. Điểm cần chú ý (Pitfalls)
- **CORS với Spring Security:** Chỉ cấu hình `WebMvcConfigurer.addCorsMappings` là chưa đủ khi bật Spring Security — preflight `OPTIONS` từ `http://localhost:5173` đi qua `FilterChainProxy` trước khi vào Spring MVC. Vì vậy `WebCorsConfig` cần cung cấp bean `CorsConfigurationSource` để `.cors(Customizer.withDefaults())` trong `SecurityConfig` dùng trực tiếp.
- **ObjectMapper cho `ApiResponse`:** Không tự `new ObjectMapper()` trong `RestAuthenticationEntryPoint` / `RestAccessDeniedHandler`, vì `ApiResponse` có field `Instant timestamp` cần `JavaTimeModule`. Hãy inject `ObjectMapper` của Spring Boot vào qua constructor!
- **Xử lý token hỏng trong Filter:** Khi `Authorization: Bearer ...` bị hết hạn hoặc sai chữ ký trong `JwtAuthenticationFilter`, chỉ cần `SecurityContextHolder.clearContext()` rồi cho `filterChain.doFilter(...)` chạy tiếp:
  - Nếu là route `permitAll()` (như `/api/public/**`), request vẫn qua bình thường.
  - Nếu là route cần đăng nhập, `FilterSecurityInterceptor` sẽ tự ném lỗi vào `RestAuthenticationEntryPoint` và trả `401 Unauthorized` gọn gàng.

### 4. Code đối chiếu đầy đủ

#### `backend/src/main/java/com/sola/common/security/JwtProperties.java`
```java
package com.sola.common.security;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

@Getter
@Setter
@ConfigurationProperties(prefix = "sola.jwt")
public class JwtProperties {

    private String secret;
    private long accessExpirationSeconds = 900L;
    private long refreshExpirationDays = 7L;
}
```

#### `backend/src/main/java/com/sola/common/security/TokenHashUtil.java`
```java
package com.sola.common.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

public final class TokenHashUtil {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int TOKEN_BYTE_LENGTH = 48;

    private TokenHashUtil() {
    }

    public static String generateOpaqueToken() {
        byte[] randomBytes = new byte[TOKEN_BYTE_LENGTH];
        SECURE_RANDOM.nextBytes(randomBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
    }

    public static String sha256Hex(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new IllegalArgumentException("Token must not be blank.");
        }
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hashed = digest.digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hashed);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm is not available.", ex);
        }
    }
}
```

#### `backend/src/main/java/com/sola/common/security/UserPrincipal.java`
```java
package com.sola.common.security;

import com.sola.identity.enums.Role;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Getter
@RequiredArgsConstructor
public class UserPrincipal implements UserDetails {

    private final UUID id;
    private final String email;
    private final String displayName;
    private final Role role;
    private final boolean active;

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
    }

    @Override
    public String getPassword() {
        return null;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return active;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return active;
    }
}
```

#### `backend/src/main/java/com/sola/common/security/JwtService.java`
```java
package com.sola.common.security;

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
public class JwtService {

    private final JwtProperties jwtProperties;
    private final SecretKey signingKey;

    public JwtService(JwtProperties jwtProperties) {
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
                .claim("displayName", user.getDisplayName())
                .claim("role", user.getRole().name())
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

        if (email == null || roleName == null) {
            throw new IllegalArgumentException("JWT token is missing required user claims.");
        }

        Role role = Role.valueOf(roleName);
        return new UserPrincipal(userId, email, displayName != null ? displayName : email, role, true);
    }

    public long getAccessExpirationSeconds() {
        return jwtProperties.getAccessExpirationSeconds();
    }
}
```

#### `backend/src/main/java/com/sola/common/security/JwtAuthenticationFilter.java`
```java
package com.sola.common.security;

import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";
    private final JwtService jwtService;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(BEARER_PREFIX.length()).trim();
        if (token.isEmpty()) {
            SecurityContextHolder.clearContext();
            filterChain.doFilter(request, response);
            return;
        }

        try {
            UserPrincipal principal = jwtService.parsePrincipal(token);
            if (SecurityContextHolder.getContext().getAuthentication() == null) {
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        principal,
                        null,
                        principal.getAuthorities()
                );
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } catch (JwtException | IllegalArgumentException ex) {
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }
}
```

#### `backend/src/main/java/com/sola/common/security/RestAuthenticationEntryPoint.java`
```java
package com.sola.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sola.common.dto.ApiResponse;
import com.sola.common.enums.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    @Override
    public void commence(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException authException
    ) throws IOException {
        response.setStatus(ErrorCode.UNAUTHORIZED.getHttpStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());

        ApiResponse<Void> body = ApiResponse.error(
                ErrorCode.UNAUTHORIZED,
                ErrorCode.UNAUTHORIZED.getDefaultMessage()
        );
        objectMapper.writeValue(response.getWriter(), body);
    }
}
```

#### `backend/src/main/java/com/sola/common/security/RestAccessDeniedHandler.java`
```java
package com.sola.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sola.common.dto.ApiResponse;
import com.sola.common.enums.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class RestAccessDeniedHandler implements AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException
    ) throws IOException {
        response.setStatus(ErrorCode.FORBIDDEN.getHttpStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());

        ApiResponse<Void> body = ApiResponse.error(
                ErrorCode.FORBIDDEN,
                ErrorCode.FORBIDDEN.getDefaultMessage()
        );
        objectMapper.writeValue(response.getWriter(), body);
    }
}
```

#### `backend/src/main/java/com/sola/common/config/WebCorsConfig.java`
```java
package com.sola.common.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class WebCorsConfig {

    @Value("${sola.cors.allowed-origins}")
    private String[] allowedOrigins;

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList(allowedOrigins));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }
}
```

#### `backend/src/main/java/com/sola/common/security/SecurityConfig.java`
```java
package com.sola.common.security;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
@EnableConfigurationProperties(JwtProperties.class)
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final RestAuthenticationEntryPoint restAuthenticationEntryPoint;
    private final RestAccessDeniedHandler restAccessDeniedHandler;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(restAuthenticationEntryPoint)
                        .accessDeniedHandler(restAccessDeniedHandler)
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers("/api/public/**").permitAll()
                        .requestMatchers("/api/auth/register", "/api/auth/login", "/api/auth/refresh").permitAll()
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                        .requestMatchers("/api/auth/logout", "/api/auth/me").authenticated()
                        .requestMatchers("/api/user/**").hasAnyRole("USER", "ADMIN")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
```

### 5. Cách kiểm tra hoàn thành bài
1. Chạy `mvn spring-boot:run` trong `d:\sola\backend`.
2. Gọi `GET http://localhost:8080/api/public/stations/featured` → phải trả `200 OK`.
3. Gọi `GET http://localhost:8080/api/auth/me` (chưa gửi token) → phải trả `401` kèm body JSON:
   ```json
   {
     "status": 401,
     "code": "UNAUTHORIZED",
     "message": "Authentication is required to access this resource.",
     "data": null,
     "timestamp": "..."
   }
   ```

---

## Bài 2.4 — Nghiệp vụ & Controller `/api/auth/**`

### 1. Mục tiêu bài học
- Hoàn thiện 4 Request DTO và 2 Response DTO cho luồng xác thực.
- Cài đặt `AuthServiceImpl`: Đăng ký, Đăng nhập, Refresh Token Rotation + Reuse Detection, Đăng xuất và lấy thông tin `/api/auth/me`.
- Expose 5 endpoint tại `AuthController` (`/api/auth/**`).

### 2. Danh sách file cần tạo mới
- `backend/src/main/java/com/sola/identity/dto/request/RegisterRequest.java`
- `backend/src/main/java/com/sola/identity/dto/request/LoginRequest.java`
- `backend/src/main/java/com/sola/identity/dto/request/RefreshTokenRequest.java`
- `backend/src/main/java/com/sola/identity/dto/request/LogoutRequest.java`
- `backend/src/main/java/com/sola/identity/dto/response/UserProfileResponse.java`
- `backend/src/main/java/com/sola/identity/dto/response/AuthResponse.java`
- `backend/src/main/java/com/sola/identity/service/AuthService.java`
- `backend/src/main/java/com/sola/identity/service/impl/AuthServiceImpl.java`
- `backend/src/main/java/com/sola/identity/controller/AuthController.java`

### 3. Điểm cần chú ý (Pitfalls)
- **Bẫy `@Transactional` Rollback khi Reuse Detection:** Mặc định Spring `@Transactional` sẽ rollback khi ném `RuntimeException` (như `AppException`). Nếu bạn gọi `refreshTokenRepository.revokeAllActiveByUserId(...)` rồi ném `new AppException(ErrorCode.REFRESH_TOKEN_REUSED)` trong cùng transaction mặc định, DB sẽ **rollback** lệnh revoke đó!
  - Khắc phục bắt buộc: đặt `@Transactional(noRollbackFor = AppException.class)` trên hàm `refresh(...)` (hoặc tương tự cho mọi hàm cần lưu trạng thái thu hồi token trước khi ném `AppException`).
- **Quy ước `ApiResponse.status`:** Endpoint `POST /api/auth/register` dùng `ApiResponse.success(...)` trả HTTP `200` để đồng bộ với field `"status": 200` bên trong JSON `ApiResponse`.
- **Chuẩn hóa email:** Luôn `.trim().toLowerCase(Locale.ROOT)` trước khi kiểm tra trùng và trước khi lưu xuống DB.

### 4. Code đối chiếu đầy đủ

#### `backend/src/main/java/com/sola/identity/dto/request/RegisterRequest.java`
```java
package com.sola.identity.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Email is required.")
    @Email(message = "Email format is invalid.")
    @Size(max = 255, message = "Email must not exceed 255 characters.")
    private String email;

    @NotBlank(message = "Password is required.")
    @Size(min = 8, max = 100, message = "Password must be between 8 and 100 characters.")
    private String password;

    @NotBlank(message = "Display name is required.")
    @Size(min = 2, max = 100, message = "Display name must be between 2 and 100 characters.")
    private String displayName;
}
```

#### `backend/src/main/java/com/sola/identity/dto/request/LoginRequest.java`
```java
package com.sola.identity.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LoginRequest {

    @NotBlank(message = "Email is required.")
    @Email(message = "Email format is invalid.")
    private String email;

    @NotBlank(message = "Password is required.")
    private String password;
}
```

#### `backend/src/main/java/com/sola/identity/dto/request/RefreshTokenRequest.java`
```java
package com.sola.identity.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class RefreshTokenRequest {

    @NotBlank(message = "Refresh token is required.")
    private String refreshToken;
}
```

#### `backend/src/main/java/com/sola/identity/dto/request/LogoutRequest.java`
```java
package com.sola.identity.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class LogoutRequest {

    @NotBlank(message = "Refresh token is required.")
    private String refreshToken;
}
```

#### `backend/src/main/java/com/sola/identity/dto/response/UserProfileResponse.java`
```java
package com.sola.identity.dto.response;

import com.sola.identity.entity.User;
import com.sola.identity.enums.Role;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserProfileResponse {

    private UUID id;
    private String email;
    private String displayName;
    private Role role;

    public static UserProfileResponse from(User user) {
        return UserProfileResponse.builder()
                .id(user.getId())
                .email(user.getEmail())
                .displayName(user.getDisplayName())
                .role(user.getRole())
                .build();
    }
}
```

#### `backend/src/main/java/com/sola/identity/dto/response/AuthResponse.java`
```java
package com.sola.identity.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {

    private String accessToken;
    private String refreshToken;
    private long expiresInSeconds;
    private UserProfileResponse user;
}
```

#### `backend/src/main/java/com/sola/identity/service/AuthService.java`
```java
package com.sola.identity.service;

import com.sola.identity.dto.request.LoginRequest;
import com.sola.identity.dto.request.LogoutRequest;
import com.sola.identity.dto.request.RefreshTokenRequest;
import com.sola.identity.dto.request.RegisterRequest;
import com.sola.identity.dto.response.AuthResponse;
import com.sola.identity.dto.response.UserProfileResponse;

import java.util.UUID;

public interface AuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);

    AuthResponse refresh(RefreshTokenRequest request);

    void logout(UUID currentUserId, LogoutRequest request);

    UserProfileResponse getCurrentUser(UUID currentUserId);
}
```

#### `backend/src/main/java/com/sola/identity/service/impl/AuthServiceImpl.java`
```java
package com.sola.identity.service.impl;

import com.sola.common.enums.ErrorCode;
import com.sola.common.exception.AppException;
import com.sola.common.security.JwtProperties;
import com.sola.common.security.JwtService;
import com.sola.common.security.TokenHashUtil;
import com.sola.identity.dto.request.LoginRequest;
import com.sola.identity.dto.request.LogoutRequest;
import com.sola.identity.dto.request.RefreshTokenRequest;
import com.sola.identity.dto.request.RegisterRequest;
import com.sola.identity.dto.response.AuthResponse;
import com.sola.identity.dto.response.UserProfileResponse;
import com.sola.identity.entity.RefreshToken;
import com.sola.identity.entity.User;
import com.sola.identity.enums.Role;
import com.sola.identity.repository.RefreshTokenRepository;
import com.sola.identity.repository.UserRepository;
import com.sola.identity.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtProperties jwtProperties;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        User newUser = User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .displayName(request.getDisplayName().trim())
                .role(Role.USER)
                .isActive(true)
                .build();

        User savedUser = userRepository.save(newUser);
        return issueTokenPair(savedUser);
    }

    @Override
    @Transactional
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.getEmail());
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new AppException(ErrorCode.INVALID_CREDENTIALS));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new AppException(ErrorCode.INVALID_CREDENTIALS);
        }

        if (!user.isActive()) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }

        return issueTokenPair(user);
    }

    @Override
    @Transactional(noRollbackFor = AppException.class)
    public AuthResponse refresh(RefreshTokenRequest request) {
        String tokenHash = TokenHashUtil.sha256Hex(request.getRefreshToken().trim());
        RefreshToken storedToken = refreshTokenRepository.findByTokenHashWithUser(tokenHash)
                .orElseThrow(() -> new AppException(ErrorCode.REFRESH_TOKEN_INVALID));

        OffsetDateTime now = OffsetDateTime.now();
        User user = storedToken.getUser();

        if (storedToken.getRevokedAt() != null) {
            refreshTokenRepository.revokeAllActiveByUserId(user.getId(), now);
            throw new AppException(ErrorCode.REFRESH_TOKEN_REUSED);
        }

        if (!storedToken.getExpiresAt().isAfter(now)) {
            storedToken.setRevokedAt(now);
            refreshTokenRepository.save(storedToken);
            throw new AppException(ErrorCode.REFRESH_TOKEN_EXPIRED);
        }

        if (!user.isActive()) {
            storedToken.setRevokedAt(now);
            refreshTokenRepository.save(storedToken);
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }

        storedToken.setRevokedAt(now);
        refreshTokenRepository.save(storedToken);

        return issueTokenPair(user);
    }

    @Override
    @Transactional
    public void logout(UUID currentUserId, LogoutRequest request) {
        String tokenHash = TokenHashUtil.sha256Hex(request.getRefreshToken().trim());
        Optional<RefreshToken> optionalToken = refreshTokenRepository.findByTokenHashWithUser(tokenHash);
        if (optionalToken.isEmpty()) {
            return;
        }

        RefreshToken storedToken = optionalToken.get();
        if (storedToken.getUser().getId().equals(currentUserId) && storedToken.getRevokedAt() == null) {
            storedToken.setRevokedAt(OffsetDateTime.now());
            refreshTokenRepository.save(storedToken);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public UserProfileResponse getCurrentUser(UUID currentUserId) {
        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new AppException(ErrorCode.UNAUTHORIZED));

        if (!user.isActive()) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }

        return UserProfileResponse.from(user);
    }

    private AuthResponse issueTokenPair(User user) {
        String accessToken = jwtService.generateAccessToken(user);
        String rawRefreshToken = TokenHashUtil.generateOpaqueToken();
        String refreshTokenHash = TokenHashUtil.sha256Hex(rawRefreshToken);

        OffsetDateTime expiresAt = OffsetDateTime.now().plusDays(jwtProperties.getRefreshExpirationDays());
        RefreshToken refreshTokenEntity = RefreshToken.builder()
                .user(user)
                .tokenHash(refreshTokenHash)
                .expiresAt(expiresAt)
                .build();
        refreshTokenRepository.save(refreshTokenEntity);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(rawRefreshToken)
                .expiresInSeconds(jwtService.getAccessExpirationSeconds())
                .user(UserProfileResponse.from(user))
                .build();
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
```

#### `backend/src/main/java/com/sola/identity/controller/AuthController.java`
```java
package com.sola.identity.controller;

import com.sola.common.dto.ApiResponse;
import com.sola.common.security.UserPrincipal;
import com.sola.identity.dto.request.LoginRequest;
import com.sola.identity.dto.request.LogoutRequest;
import com.sola.identity.dto.request.RefreshTokenRequest;
import com.sola.identity.dto.request.RegisterRequest;
import com.sola.identity.dto.response.AuthResponse;
import com.sola.identity.dto.response.UserProfileResponse;
import com.sola.identity.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ApiResponse<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ApiResponse.success(authService.register(request));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.success(authService.login(request));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ApiResponse.success(authService.refresh(request));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody LogoutRequest request
    ) {
        authService.logout(principal.getId(), request);
        return ApiResponse.success(null);
    }

    @GetMapping("/me")
    public ApiResponse<UserProfileResponse> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ApiResponse.success(authService.getCurrentUser(principal.getId()));
    }
}
```

### 5. Cách kiểm tra hoàn thành bài
1. Chạy `mvn spring-boot:run`.
2. Vào `http://localhost:8080/swagger-ui.html`, gọi `POST /api/auth/login` với `minh.nguyen@example.com` / `User@123`.
3. Copy `accessToken`, bấm nút **Authorize** góc phải trên Swagger UI và dán token vào.
4. Gọi `GET /api/auth/me` → phải trả thông tin `Minh Nguyễn`, role `USER`.

---

## Bài 2.5 — Module `playback` & API `POST /api/user/playback/sync-guest`

### 1. Mục tiêu bài học
- Bổ sung truy vấn theo lô trong `catalog` (`ContentSourceRepository` và `EpisodeRepository.findAllWithSourceByIdIn`).
- Tạo các Enum, Entity và Repository cho `playback_progress` và `listening_sessions` khớp `V1__init_schema.sql`.
- Xây dựng `GuestSyncServiceImpl` thực hiện **Smart Merge** tiến độ tập Podcast và chống trùng phiên nghe.
- Mở endpoint `POST /api/user/playback/sync-guest` cho `USER` và `ADMIN`.

### 2. Danh sách file cần tạo / cập nhật
- Tạo mới: `backend/src/main/java/com/sola/catalog/repository/ContentSourceRepository.java`
- Cập nhật: `backend/src/main/java/com/sola/catalog/repository/EpisodeRepository.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/enums/PlaybackStatus.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/enums/SessionType.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/entity/PlaybackProgress.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/entity/ListeningSession.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/repository/PlaybackProgressRepository.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/repository/ListeningSessionRepository.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/dto/request/GuestEpisodeProgressItem.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/dto/request/GuestListeningSessionItem.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/dto/request/GuestSyncRequest.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/dto/response/GuestSyncResponse.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/service/GuestSyncService.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/service/impl/GuestSyncServiceImpl.java`
- Tạo mới: `backend/src/main/java/com/sola/playback/controller/UserPlaybackController.java`

### 3. Điểm cần chú ý (Pitfalls)
- **Không leak nguồn riêng tư của người khác:** Khi khách gửi lên `episodeId` / `sourceId` / `stationId`, phải kiểm tra xem nguồn đó thuộc `CURATED_PUBLIC` hoặc thuộc chính `currentUserId` (`is_public` hoặc chính chủ với `MoodStation`). Nếu người dùng gửi UUID thuộc `USER_PRIVATE` của người khác hoặc UUID không tồn tại, phải bỏ qua an toàn (`skippedCount++`) chứ không báo lỗi 500 hoặc gán FK lỗi.
- **Tránh N+1 khi sync nhiều mục:** Gom toàn bộ `episodeId`, `stationId`, `sourceId` và load theo lô bằng `findAllById` / `findAllWithSourceByIdIn`, tuyệt đối không gọi `findById` bên trong vòng `for`.
- **Chống trùng trong chính 1 request:** Nếu payload gửi lên 2 phần tử trùng `episodeId` hoặc 2 session trùng `(startedAt, endedAt)`, phải khử trùng ngay trong memory trước khi lưu để không chạm constraint `UNIQUE (user_id, started_at, ended_at)` hoặc `UNIQUE (user_id, episode_id)`.

### 4. Code đối chiếu đầy đủ

#### `backend/src/main/java/com/sola/catalog/repository/ContentSourceRepository.java`
```java
package com.sola.catalog.repository;

import com.sola.catalog.entity.ContentSource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface ContentSourceRepository extends JpaRepository<ContentSource, UUID> {
}
```

#### `backend/src/main/java/com/sola/catalog/repository/EpisodeRepository.java`
```java
package com.sola.catalog.repository;

import com.sola.catalog.entity.Episode;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface EpisodeRepository extends JpaRepository<Episode, UUID> {

    @Query(
            value = """
                    select e from Episode e
                    join fetch e.source s
                    where s.visibility = 'CURATED_PUBLIC'
                      and (lower(e.title) like :pattern or lower(s.title) like :pattern)
                    """,
            countQuery = """
                    select count(e) from Episode e
                    join e.source s
                    where s.visibility = 'CURATED_PUBLIC'
                      and (lower(e.title) like :pattern or lower(s.title) like :pattern)
                    """
    )
    Page<Episode> searchPublicEpisodes(@Param("pattern") String pattern, Pageable pageable);

    @Query("select e from Episode e join fetch e.source where e.id in :ids")
    List<Episode> findAllWithSourceByIdIn(@Param("ids") Collection<UUID> ids);
}
```

#### `backend/src/main/java/com/sola/playback/enums/PlaybackStatus.java`
```java
package com.sola.playback.enums;

public enum PlaybackStatus {
    IN_PROGRESS,
    COMPLETED
}
```

#### `backend/src/main/java/com/sola/playback/enums/SessionType.java`
```java
package com.sola.playback.enums;

public enum SessionType {
    RADIO,
    PODCAST,
    AMBIENT_ONLY
}
```

#### `backend/src/main/java/com/sola/playback/entity/PlaybackProgress.java`
```java
package com.sola.playback.entity;

import com.sola.catalog.entity.Episode;
import com.sola.identity.entity.User;
import com.sola.playback.enums.PlaybackStatus;
import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "playback_progress")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PlaybackProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "episode_id", nullable = false)
    private Episode episode;

    @Column(name = "position_seconds", nullable = false)
    private int positionSeconds;

    @Column(name = "duration_seconds")
    private Integer durationSeconds;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PlaybackStatus status;

    @Column(name = "last_played_at", nullable = false)
    private OffsetDateTime lastPlayedAt;
}
```

#### `backend/src/main/java/com/sola/playback/entity/ListeningSession.java`
```java
package com.sola.playback.entity;

import com.sola.catalog.entity.ContentSource;
import com.sola.catalog.entity.Episode;
import com.sola.identity.entity.User;
import com.sola.playback.enums.SessionType;
import com.sola.station.entity.MoodStation;
import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "listening_sessions")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ListeningSession {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "station_id")
    private MoodStation station;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_id")
    private ContentSource source;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "episode_id")
    private Episode episode;

    @Enumerated(EnumType.STRING)
    @Column(name = "session_type", nullable = false, length = 20)
    private SessionType sessionType;

    @Column(name = "focus_mode", nullable = false)
    private boolean focusMode;

    @Column(name = "listened_seconds", nullable = false)
    private int listenedSeconds;

    @Column(name = "started_at", nullable = false)
    private OffsetDateTime startedAt;

    @Column(name = "ended_at", nullable = false)
    private OffsetDateTime endedAt;
}
```

#### `backend/src/main/java/com/sola/playback/repository/PlaybackProgressRepository.java`
```java
package com.sola.playback.repository;

import com.sola.playback.entity.PlaybackProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

@Repository
public interface PlaybackProgressRepository extends JpaRepository<PlaybackProgress, UUID> {

    List<PlaybackProgress> findByUserIdAndEpisodeIdIn(UUID userId, Collection<UUID> episodeIds);
}
```

#### `backend/src/main/java/com/sola/playback/repository/ListeningSessionRepository.java`
```java
package com.sola.playback.repository;

import com.sola.playback.entity.ListeningSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.UUID;

@Repository
public interface ListeningSessionRepository extends JpaRepository<ListeningSession, UUID> {

    boolean existsByUserIdAndStartedAtAndEndedAt(UUID userId, OffsetDateTime startedAt, OffsetDateTime endedAt);
}
```

#### `backend/src/main/java/com/sola/playback/dto/request/GuestEpisodeProgressItem.java`
```java
package com.sola.playback.dto.request;

import com.sola.playback.enums.PlaybackStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GuestEpisodeProgressItem {

    @NotNull(message = "Episode ID is required.")
    private UUID episodeId;

    @Min(value = 0, message = "Position seconds must be >= 0.")
    private int positionSeconds;

    @Min(value = 1, message = "Duration seconds must be >= 1.")
    private Integer durationSeconds;

    @NotNull(message = "Playback status is required.")
    private PlaybackStatus status;

    @NotNull(message = "Last played timestamp is required.")
    private OffsetDateTime lastPlayedAt;
}
```

#### `backend/src/main/java/com/sola/playback/dto/request/GuestListeningSessionItem.java`
```java
package com.sola.playback.dto.request;

import com.sola.playback.enums.SessionType;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.OffsetDateTime;
import java.util.UUID;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GuestListeningSessionItem {

    private UUID stationId;
    private UUID sourceId;
    private UUID episodeId;

    @NotNull(message = "Session type is required.")
    private SessionType sessionType;

    private boolean focusMode;

    @Min(value = 0, message = "Listened seconds must be >= 0.")
    private int listenedSeconds;

    @NotNull(message = "Session start time is required.")
    private OffsetDateTime startedAt;

    @NotNull(message = "Session end time is required.")
    private OffsetDateTime endedAt;
}
```

#### `backend/src/main/java/com/sola/playback/dto/request/GuestSyncRequest.java`
```java
package com.sola.playback.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class GuestSyncRequest {

    @Valid
    @Size(max = 200, message = "At most 200 episode progress entries can be synced at once.")
    private List<GuestEpisodeProgressItem> episodeProgress = new ArrayList<>();

    @Valid
    @Size(max = 200, message = "At most 200 listening sessions can be synced at once.")
    private List<GuestListeningSessionItem> pendingSessions = new ArrayList<>();
}
```

#### `backend/src/main/java/com/sola/playback/dto/response/GuestSyncResponse.java`
```java
package com.sola.playback.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GuestSyncResponse {

    private int syncedProgressCount;
    private int syncedSessionsCount;
    private int skippedCount;
}
```

#### `backend/src/main/java/com/sola/playback/service/GuestSyncService.java`
```java
package com.sola.playback.service;

import com.sola.playback.dto.request.GuestSyncRequest;
import com.sola.playback.dto.response.GuestSyncResponse;

import java.util.UUID;

public interface GuestSyncService {

    GuestSyncResponse syncGuestData(UUID currentUserId, GuestSyncRequest request);
}
```

#### `backend/src/main/java/com/sola/playback/service/impl/GuestSyncServiceImpl.java`
```java
package com.sola.playback.service.impl;

import com.sola.catalog.entity.ContentSource;
import com.sola.catalog.entity.Episode;
import com.sola.catalog.repository.ContentSourceRepository;
import com.sola.catalog.repository.EpisodeRepository;
import com.sola.common.enums.ErrorCode;
import com.sola.common.exception.AppException;
import com.sola.identity.entity.User;
import com.sola.identity.repository.UserRepository;
import com.sola.playback.dto.request.GuestEpisodeProgressItem;
import com.sola.playback.dto.request.GuestListeningSessionItem;
import com.sola.playback.dto.request.GuestSyncRequest;
import com.sola.playback.dto.response.GuestSyncResponse;
import com.sola.playback.entity.ListeningSession;
import com.sola.playback.entity.PlaybackProgress;
import com.sola.playback.enums.PlaybackStatus;
import com.sola.playback.repository.ListeningSessionRepository;
import com.sola.playback.repository.PlaybackProgressRepository;
import com.sola.playback.service.GuestSyncService;
import com.sola.station.entity.MoodStation;
import com.sola.station.repository.MoodStationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@RequiredArgsConstructor
public class GuestSyncServiceImpl implements GuestSyncService {

    private static final String VISIBILITY_PUBLIC = "CURATED_PUBLIC";

    private final UserRepository userRepository;
    private final EpisodeRepository episodeRepository;
    private final ContentSourceRepository contentSourceRepository;
    private final MoodStationRepository moodStationRepository;
    private final PlaybackProgressRepository playbackProgressRepository;
    private final ListeningSessionRepository listeningSessionRepository;

    @Override
    @Transactional
    public GuestSyncResponse syncGuestData(UUID currentUserId, GuestSyncRequest request) {
        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new AppException(ErrorCode.UNAUTHORIZED));

        if (!currentUser.isActive()) {
            throw new AppException(ErrorCode.ACCOUNT_DISABLED);
        }

        List<GuestEpisodeProgressItem> progressItems =
                request.getEpisodeProgress() != null ? request.getEpisodeProgress() : List.of();
        List<GuestListeningSessionItem> sessionItems =
                request.getPendingSessions() != null ? request.getPendingSessions() : List.of();

        int skippedCount = 0;

        // 1. Deduplicate incoming episode progress items using the same Smart Merge rules
        Map<UUID, GuestEpisodeProgressItem> mergedInputByEpisode = new LinkedHashMap<>();
        for (GuestEpisodeProgressItem item : progressItems) {
            GuestEpisodeProgressItem existingInput = mergedInputByEpisode.get(item.getEpisodeId());
            if (existingInput == null || shouldIncomingWin(
                    existingInput.getStatus(),
                    existingInput.getLastPlayedAt(),
                    existingInput.getPositionSeconds(),
                    item.getStatus(),
                    item.getLastPlayedAt(),
                    item.getPositionSeconds()
            )) {
                mergedInputByEpisode.put(item.getEpisodeId(), item);
            } else {
                skippedCount++;
            }
        }

        // 2. Batch load all episodes referenced by either progress or sessions
        Set<UUID> allEpisodeIds = new HashSet<>(mergedInputByEpisode.keySet());
        Set<UUID> allStationIds = new HashSet<>();
        Set<UUID> allSourceIds = new HashSet<>();
        for (GuestListeningSessionItem sessionItem : sessionItems) {
            if (sessionItem.getEpisodeId() != null) {
                allEpisodeIds.add(sessionItem.getEpisodeId());
            }
            if (sessionItem.getStationId() != null) {
                allStationIds.add(sessionItem.getStationId());
            }
            if (sessionItem.getSourceId() != null) {
                allSourceIds.add(sessionItem.getSourceId());
            }
        }

        Map<UUID, Episode> accessibleEpisodes = loadAccessibleEpisodes(allEpisodeIds, currentUserId);
        Map<UUID, MoodStation> accessibleStations = loadAccessibleStations(allStationIds, currentUserId);
        Map<UUID, ContentSource> accessibleSources = loadAccessibleSources(allSourceIds, currentUserId);

        // 3. Merge episode progress against database records
        int syncedProgressCount = 0;
        if (!mergedInputByEpisode.isEmpty()) {
            List<PlaybackProgress> existingProgressList = playbackProgressRepository
                    .findByUserIdAndEpisodeIdIn(currentUserId, mergedInputByEpisode.keySet());

            Map<UUID, PlaybackProgress> existingProgressByEpisode = new HashMap<>();
            for (PlaybackProgress progress : existingProgressList) {
                existingProgressByEpisode.put(progress.getEpisode().getId(), progress);
            }

            List<PlaybackProgress> toSave = new ArrayList<>();
            for (Map.Entry<UUID, GuestEpisodeProgressItem> entry : mergedInputByEpisode.entrySet()) {
                UUID episodeId = entry.getKey();
                GuestEpisodeProgressItem incoming = entry.getValue();

                Episode episode = accessibleEpisodes.get(episodeId);
                if (episode == null) {
                    skippedCount++;
                    continue;
                }

                Integer resolvedDuration = incoming.getDurationSeconds() != null
                        ? incoming.getDurationSeconds()
                        : episode.getDurationSeconds();
                int normalizedPosition = clampPosition(incoming.getPositionSeconds(), resolvedDuration);

                PlaybackProgress existing = existingProgressByEpisode.get(episodeId);
                if (existing == null) {
                    PlaybackProgress created = PlaybackProgress.builder()
                            .user(currentUser)
                            .episode(episode)
                            .positionSeconds(normalizedPosition)
                            .durationSeconds(resolvedDuration)
                            .status(incoming.getStatus())
                            .lastPlayedAt(incoming.getLastPlayedAt())
                            .build();
                    toSave.add(created);
                    syncedProgressCount++;
                    continue;
                }

                if (shouldIncomingWin(
                        existing.getStatus(),
                        existing.getLastPlayedAt(),
                        existing.getPositionSeconds(),
                        incoming.getStatus(),
                        incoming.getLastPlayedAt(),
                        normalizedPosition
                )) {
                    existing.setStatus(incoming.getStatus());
                    existing.setPositionSeconds(normalizedPosition);
                    if (resolvedDuration != null) {
                        existing.setDurationSeconds(resolvedDuration);
                    }
                    existing.setLastPlayedAt(incoming.getLastPlayedAt());
                    toSave.add(existing);
                    syncedProgressCount++;
                } else if (existing.getStatus() == PlaybackStatus.COMPLETED
                        && incoming.getStatus() == PlaybackStatus.COMPLETED
                        && normalizedPosition > existing.getPositionSeconds()) {
                    existing.setPositionSeconds(normalizedPosition);
                    existing.setLastPlayedAt(incoming.getLastPlayedAt());
                    toSave.add(existing);
                    syncedProgressCount++;
                } else {
                    skippedCount++;
                }
            }

            if (!toSave.isEmpty()) {
                playbackProgressRepository.saveAll(toSave);
            }
        }

        // 4. Insert non-duplicate listening sessions
        int syncedSessionsCount = 0;
        if (!sessionItems.isEmpty()) {
            Set<String> seenSessionWindows = new HashSet<>();
            List<ListeningSession> sessionsToSave = new ArrayList<>();

            for (GuestListeningSessionItem item : sessionItems) {
                if (item.getEndedAt().isBefore(item.getStartedAt())) {
                    skippedCount++;
                    continue;
                }

                String windowKey = item.getStartedAt().toInstant() + "|" + item.getEndedAt().toInstant();
                if (!seenSessionWindows.add(windowKey)) {
                    skippedCount++;
                    continue;
                }

                if (listeningSessionRepository.existsByUserIdAndStartedAtAndEndedAt(
                        currentUserId, item.getStartedAt(), item.getEndedAt())) {
                    skippedCount++;
                    continue;
                }

                MoodStation station = item.getStationId() != null
                        ? accessibleStations.get(item.getStationId())
                        : null;
                ContentSource source = item.getSourceId() != null
                        ? accessibleSources.get(item.getSourceId())
                        : null;
                Episode episode = item.getEpisodeId() != null
                        ? accessibleEpisodes.get(item.getEpisodeId())
                        : null;

                ListeningSession sessionEntity = ListeningSession.builder()
                        .user(currentUser)
                        .station(station)
                        .source(source)
                        .episode(episode)
                        .sessionType(item.getSessionType())
                        .focusMode(item.isFocusMode())
                        .listenedSeconds(item.getListenedSeconds())
                        .startedAt(item.getStartedAt())
                        .endedAt(item.getEndedAt())
                        .build();

                sessionsToSave.add(sessionEntity);
                syncedSessionsCount++;
            }

            if (!sessionsToSave.isEmpty()) {
                listeningSessionRepository.saveAll(sessionsToSave);
            }
        }

        return GuestSyncResponse.builder()
                .syncedProgressCount(syncedProgressCount)
                .syncedSessionsCount(syncedSessionsCount)
                .skippedCount(skippedCount)
                .build();
    }

    private boolean shouldIncomingWin(
            PlaybackStatus currentStatus,
            java.time.OffsetDateTime currentPlayedAt,
            int currentPosition,
            PlaybackStatus incomingStatus,
            java.time.OffsetDateTime incomingPlayedAt,
            int incomingPosition
    ) {
        if (currentStatus == PlaybackStatus.COMPLETED && incomingStatus != PlaybackStatus.COMPLETED) {
            return false;
        }
        if (incomingStatus == PlaybackStatus.COMPLETED && currentStatus != PlaybackStatus.COMPLETED) {
            return true;
        }
        if (incomingPlayedAt.isAfter(currentPlayedAt)) {
            return true;
        }
        if (incomingPlayedAt.isEqual(currentPlayedAt)) {
            return incomingPosition > currentPosition;
        }
        return false;
    }

    private int clampPosition(int positionSeconds, Integer durationSeconds) {
        int safePosition = Math.max(0, positionSeconds);
        if (durationSeconds != null && durationSeconds > 0) {
            return Math.min(safePosition, durationSeconds);
        }
        return safePosition;
    }

    private Map<UUID, Episode> loadAccessibleEpisodes(Set<UUID> episodeIds, UUID currentUserId) {
        if (episodeIds.isEmpty()) {
            return Map.of();
        }
        Map<UUID, Episode> result = new HashMap<>();
        for (Episode episode : episodeRepository.findAllWithSourceByIdIn(episodeIds)) {
            ContentSource source = episode.getSource();
            boolean isPublic = VISIBILITY_PUBLIC.equals(source.getVisibility());
            boolean isOwner = source.getOwner() != null && source.getOwner().getId().equals(currentUserId);
            if (isPublic || isOwner) {
                result.put(episode.getId(), episode);
            }
        }
        return result;
    }

    private Map<UUID, MoodStation> loadAccessibleStations(Set<UUID> stationIds, UUID currentUserId) {
        if (stationIds.isEmpty()) {
            return Map.of();
        }
        Map<UUID, MoodStation> result = new HashMap<>();
        for (MoodStation station : moodStationRepository.findAllById(stationIds)) {
            boolean isPublic = station.isPublic() && !station.isHiddenByAdmin();
            boolean isOwner = station.getOwner() != null && station.getOwner().getId().equals(currentUserId);
            if (isPublic || isOwner) {
                result.put(station.getId(), station);
            }
        }
        return result;
    }

    private Map<UUID, ContentSource> loadAccessibleSources(Set<UUID> sourceIds, UUID currentUserId) {
        if (sourceIds.isEmpty()) {
            return Map.of();
        }
        Map<UUID, ContentSource> result = new HashMap<>();
        for (ContentSource source : contentSourceRepository.findAllById(sourceIds)) {
            boolean isPublic = VISIBILITY_PUBLIC.equals(source.getVisibility());
            boolean isOwner = source.getOwner() != null && source.getOwner().getId().equals(currentUserId);
            if (isPublic || isOwner) {
                result.put(source.getId(), source);
            }
        }
        return result;
    }
}
```

#### `backend/src/main/java/com/sola/playback/controller/UserPlaybackController.java`
```java
package com.sola.playback.controller;

import com.sola.common.dto.ApiResponse;
import com.sola.common.security.UserPrincipal;
import com.sola.playback.dto.request.GuestSyncRequest;
import com.sola.playback.dto.response.GuestSyncResponse;
import com.sola.playback.service.GuestSyncService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/user/playback")
public class UserPlaybackController {

    private final GuestSyncService guestSyncService;

    @PostMapping("/sync-guest")
    public ApiResponse<GuestSyncResponse> syncGuestData(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody GuestSyncRequest request
    ) {
        return ApiResponse.success(guestSyncService.syncGuestData(principal.getId(), request));
    }
}
```

### 5. Cách kiểm tra hoàn thành bài
Chạy:
```powershell
mvn -q clean test-compile
```
Và khởi động ứng dụng `mvn spring-boot:run`, kiểm tra `POST /api/user/playback/sync-guest` xuất hiện trên Swagger UI dưới nhóm `user-playback-controller`.

---

## Bài 2.6 — Kiểm thử End-to-End Backend Chặng 2

Sau khi tự code xong 5 bài trên, hãy chạy lần lượt 8 kịch bản bên dưới trên PowerShell (hoặc Swagger UI) khi Backend đang chạy ở `http://localhost:8080`.

### Checklist 8 kịch bản bắt buộc phải pass

1. **Public API không cần token → `200 OK`**
2. **`GET /api/auth/me` không có token → `401 Unauthorized` (`code = "UNAUTHORIZED"`)**
3. **Đăng nhập tài khoản mẫu `USER` (`minh.nguyen@example.com` / `User@123`) & `ADMIN` (`admin@sola.local` / `Admin@123`) → nhận `accessToken`, `refreshToken`, đúng `role`**
4. **Đăng ký mới `POST /api/auth/register` → thành công `200`; đăng ký lại cùng email → `409` (`code = "EMAIL_ALREADY_EXISTS"`)**
5. **Xoay vòng token `POST /api/auth/refresh` với `refreshToken1` → nhận `refreshToken2`**
6. **Kiểm tra Reuse Detection:**
   - Gọi lại `POST /api/auth/refresh` bằng `refreshToken1` (đã dùng rồi) → phải trả `401` (`code = "REFRESH_TOKEN_REUSED"`).
   - Gọi tiếp `POST /api/auth/refresh` bằng `refreshToken2` ngay sau đó → **phải bị từ chối `401` (`code = "REFRESH_TOKEN_REUSED"`)** vì toàn bộ phiên đã bị thu hồi và không bị `@Transactional` rollback.
7. **Đăng xuất `POST /api/auth/logout` bằng `accessToken` + `refreshToken` → thu hồi token hiện tại (gọi refresh lại bằng token đó phải bị từ chối `401`)**
8. **Đồng bộ dữ liệu Khách `POST /api/user/playback/sync-guest`:**
   - Gửi 1 tập hợp lệ + 1 UUID không tồn tại + 2 phiên nghe trùng nhau → `syncedProgressCount = 1`, `syncedSessionsCount = 1`, `skippedCount = 2`.
   - Gửi lại cùng tập đó với `status = COMPLETED`, rồi gửi lại lần nữa với `status = IN_PROGRESS` và thời gian mới hơn → bản `COMPLETED` vẫn phải giữ nguyên trong DB (`skippedCount = 1`).

### Script PowerShell chạy nhanh toàn bộ kịch bản (1 → 8)

```powershell
$base = "http://localhost:8080"

# 1. Public API
$featured = Invoke-RestMethod -Method Get -Uri "$base/api/public/stations/featured"
Write-Host "[1] Public stations count:" $featured.data.Count

# 2. /api/auth/me without token -> expect 401
try {
    Invoke-RestMethod -Method Get -Uri "$base/api/auth/me"
    throw "Expected 401!"
} catch {
    Write-Host "[2] /me without token:" $_.ErrorDetails.Message
}

# 3. Login USER & ADMIN
$userLogin = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType "application/json" `
    -Body '{"email":"minh.nguyen@example.com","password":"User@123"}'
Write-Host "[3a] USER role:" $userLogin.data.user.role

$adminLogin = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType "application/json" `
    -Body '{"email":"admin@sola.local","password":"Admin@123"}'
Write-Host "[3b] ADMIN role:" $adminLogin.data.user.role

# 4. Register new user + duplicate check
$randEmail = "sola.test.$(Get-Random)@example.com"
$regBody = @{ email = $randEmail; password = "Password123!"; displayName = "Test User" } | ConvertTo-Json
$regRes = Invoke-RestMethod -Method Post -Uri "$base/api/auth/register" -ContentType "application/json" -Body $regBody
Write-Host "[4a] Registered user:" $regRes.data.user.email

try {
    Invoke-RestMethod -Method Post -Uri "$base/api/auth/register" -ContentType "application/json" -Body $regBody
    throw "Expected 409!"
} catch {
    Write-Host "[4b] Duplicate register:" $_.ErrorDetails.Message
}

# 5. Refresh Token Rotation
$rt1 = $regRes.data.refreshToken
$rotRes = Invoke-RestMethod -Method Post -Uri "$base/api/auth/refresh" -ContentType "application/json" `
    -Body (@{ refreshToken = $rt1 } | ConvertTo-Json)
$rt2 = $rotRes.data.refreshToken
Write-Host "[5] Rotated refresh token OK"

# 6. Reuse Detection (send rt1 again -> both rt1 and rt2 must fail!)
try {
    Invoke-RestMethod -Method Post -Uri "$base/api/auth/refresh" -ContentType "application/json" `
        -Body (@{ refreshToken = $rt1 } | ConvertTo-Json)
    throw "Expected 401 REUSED!"
} catch {
    Write-Host "[6a] Reuse rt1:" $_.ErrorDetails.Message
}

try {
    Invoke-RestMethod -Method Post -Uri "$base/api/auth/refresh" -ContentType "application/json" `
        -Body (@{ refreshToken = $rt2 } | ConvertTo-Json)
    throw "Expected rt2 to be revoked too!"
} catch {
    Write-Host "[6b] rt2 after reuse detection:" $_.ErrorDetails.Message
}

# 7. Fresh login + Logout
$freshLogin = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType "application/json" `
    -Body $regBody
$headers = @{ Authorization = "Bearer $($freshLogin.data.accessToken)" }
Invoke-RestMethod -Method Post -Uri "$base/api/auth/logout" -Headers $headers -ContentType "application/json" `
    -Body (@{ refreshToken = $freshLogin.data.refreshToken } | ConvertTo-Json) | Out-Null
Write-Host "[7] Logout OK"

# 8. Guest Sync Smart Merge + Deduplication
$epList = Invoke-RestMethod -Method Get -Uri "$base/api/public/episodes?page=0&size=1"
$epId = $epList.data.content[0].id
$loginForSync = Invoke-RestMethod -Method Post -Uri "$base/api/auth/login" -ContentType "application/json" -Body $regBody
$syncHeaders = @{ Authorization = "Bearer $($loginForSync.data.accessToken)" }

$syncPayload = @{
    episodeProgress = @(
        @{
            episodeId = $epId
            positionSeconds = 120
            durationSeconds = 1200
            status = "IN_PROGRESS"
            lastPlayedAt = "2026-11-30T08:00:00Z"
        },
        @{
            episodeId = "00000000-0000-0000-0000-000000000000"
            positionSeconds = 30
            durationSeconds = 300
            status = "IN_PROGRESS"
            lastPlayedAt = "2026-11-30T08:00:00Z"
        }
    )
    pendingSessions = @(
        @{
            sessionType = "PODCAST"
            focusMode = $true
            listenedSeconds = 1500
            startedAt = "2026-11-30T07:00:00Z"
            endedAt = "2026-11-30T07:25:00Z"
        },
        @{
            sessionType = "PODCAST"
            focusMode = $true
            listenedSeconds = 1500
            startedAt = "2026-11-30T07:00:00Z"
            endedAt = "2026-11-30T07:25:00Z"
        }
    )
} | ConvertTo-Json -Depth 5

$syncRes1 = Invoke-RestMethod -Method Post -Uri "$base/api/user/playback/sync-guest" `
    -Headers $syncHeaders -ContentType "application/json" -Body $syncPayload
Write-Host "[8a] Sync 1:" ($syncRes1.data | ConvertTo-Json -Compress)

# Mark COMPLETED -> should win; then send IN_PROGRESS with newer timestamp -> should be skipped
$syncCompleted = @{
    episodeProgress = @(
        @{
            episodeId = $epId
            positionSeconds = 1200
            durationSeconds = 1200
            status = "COMPLETED"
            lastPlayedAt = "2026-11-30T08:10:00Z"
        }
    )
    pendingSessions = @()
} | ConvertTo-Json -Depth 5
$syncRes2 = Invoke-RestMethod -Method Post -Uri "$base/api/user/playback/sync-guest" `
    -Headers $syncHeaders -ContentType "application/json" -Body $syncCompleted
Write-Host "[8b] Sync COMPLETED:" ($syncRes2.data | ConvertTo-Json -Compress)

$syncOlderState = @{
    episodeProgress = @(
        @{
            episodeId = $epId
            positionSeconds = 400
            durationSeconds = 1200
            status = "IN_PROGRESS"
            lastPlayedAt = "2026-11-30T09:00:00Z"
        }
    )
    pendingSessions = @()
} | ConvertTo-Json -Depth 5
$syncRes3 = Invoke-RestMethod -Method Post -Uri "$base/api/user/playback/sync-guest" `
    -Headers $syncHeaders -ContentType "application/json" -Body $syncOlderState
Write-Host "[8c] Sync IN_PROGRESS after COMPLETED (must skip):" ($syncRes3.data | ConvertTo-Json -Compress)
```
