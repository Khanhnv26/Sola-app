package com.sola.identity.service.impl;

import com.sola.common.enums.ErrorCode;
import com.sola.common.exception.AppException;
import com.sola.common.security.properties.JwtProperties;
import com.sola.common.security.util.JwtUtils;
import com.sola.common.security.util.TokenHashUtils;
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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    private PasswordEncoder passwordEncoder;
    private JwtUtils jwtUtils;
    private JwtProperties jwtProperties;
    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        jwtProperties = new JwtProperties();
        jwtProperties.setSecret("sola-test-secret-key-must-be-at-least-32-bytes-long");
        jwtProperties.setAccessExpirationSeconds(900L);
        jwtProperties.setRefreshExpirationDays(7L);

        jwtUtils = new JwtUtils(jwtProperties);
        authService = new AuthServiceImpl(
                userRepository,
                refreshTokenRepository,
                passwordEncoder,
                jwtUtils,
                jwtProperties
        );
    }

    @Test
    void register_createsUserAndIssuesTokenPair() {
        RegisterRequest request = new RegisterRequest("  New.User@Example.com ", "Password123!", "  Lan Anh  ");
        when(userRepository.existsByEmailIgnoreCase("new.user@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });

        AuthResponse response = authService.register(request);

        assertNotNull(response.getAccessToken());
        assertNotNull(response.getRefreshToken());
        assertEquals(900L, response.getExpiresInSeconds());
        assertEquals("new.user@example.com", response.getUser().getEmail());
        assertEquals("Lan Anh", response.getUser().getDisplayName());
        assertEquals(Role.USER, response.getUser().getRole());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertTrue(passwordEncoder.matches("Password123!", userCaptor.getValue().getPasswordHash()));
        assertTrue(userCaptor.getValue().isActive());
        verify(refreshTokenRepository).save(any(RefreshToken.class));
    }

    @Test
    void register_rejectsDuplicateEmail() {
        RegisterRequest request = new RegisterRequest("minh@example.com", "Password123!", "Minh");
        when(userRepository.existsByEmailIgnoreCase("minh@example.com")).thenReturn(true);

        AppException ex = assertThrows(AppException.class, () -> authService.register(request));

        assertEquals(ErrorCode.EMAIL_ALREADY_EXISTS, ex.getErrorCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void login_validCredentialsReturnsTokens() {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .email("user@example.com")
                .passwordHash(passwordEncoder.encode("Secret123!"))
                .displayName("Minh")
                .role(Role.USER)
                .isActive(true)
                .build();
        when(userRepository.findByEmailIgnoreCase("user@example.com")).thenReturn(Optional.of(user));

        AuthResponse response = authService.login(new LoginRequest("USER@example.com", "Secret123!"));

        assertEquals(userId, response.getUser().getId());
        assertNotNull(response.getAccessToken());
        assertNotNull(response.getRefreshToken());
        assertEquals(userId, jwtUtils.parsePrincipal(response.getAccessToken()).getId());
    }

    @Test
    void login_disabledUserThrowsAccountDisabled() {
        User user = User.builder()
                .id(UUID.randomUUID())
                .email("disabled@example.com")
                .passwordHash(passwordEncoder.encode("Secret123!"))
                .displayName("Disabled")
                .role(Role.USER)
                .isActive(false)
                .build();
        when(userRepository.findByEmailIgnoreCase("disabled@example.com")).thenReturn(Optional.of(user));

        AppException ex = assertThrows(AppException.class,
                () -> authService.login(new LoginRequest("disabled@example.com", "Secret123!")));

        assertEquals(ErrorCode.ACCOUNT_DISABLED, ex.getErrorCode());
    }

    @Test
    void refresh_rotatesValidToken() {
        User user = User.builder()
                .id(UUID.randomUUID())
                .email("user@example.com")
                .displayName("User")
                .role(Role.USER)
                .isActive(true)
                .build();
        String rawToken = "valid-refresh-token";
        RefreshToken stored = RefreshToken.builder()
                .id(UUID.randomUUID())
                .user(user)
                .tokenHash(TokenHashUtils.sha256Hex(rawToken))
                .expiresAt(OffsetDateTime.now().plusDays(1))
                .build();
        when(refreshTokenRepository.findByTokenHashWithUser(stored.getTokenHash()))
                .thenReturn(Optional.of(stored));

        AuthResponse response = authService.refresh(new RefreshTokenRequest(rawToken));

        assertNotNull(stored.getRevokedAt());
        assertNotNull(response.getRefreshToken());
        assertNotEquals(rawToken, response.getRefreshToken());
        verify(refreshTokenRepository, times(2)).save(any(RefreshToken.class));
    }

    @Test
    void refresh_revokedTokenTriggersReuseDetection() {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .email("user@example.com")
                .displayName("User")
                .role(Role.USER)
                .isActive(true)
                .build();
        String rawToken = "already-revoked-token";
        RefreshToken stored = RefreshToken.builder()
                .id(UUID.randomUUID())
                .user(user)
                .tokenHash(TokenHashUtils.sha256Hex(rawToken))
                .expiresAt(OffsetDateTime.now().plusDays(1))
                .revokedAt(OffsetDateTime.now().minusMinutes(5))
                .build();
        when(refreshTokenRepository.findByTokenHashWithUser(stored.getTokenHash()))
                .thenReturn(Optional.of(stored));

        AppException ex = assertThrows(AppException.class,
                () -> authService.refresh(new RefreshTokenRequest(rawToken)));

        assertEquals(ErrorCode.REFRESH_TOKEN_REUSED, ex.getErrorCode());
        verify(refreshTokenRepository).revokeAllActiveByUserId(eq(userId), any(OffsetDateTime.class));
    }

    @Test
    void refresh_expiredTokenMarksRevokedAndThrows() {
        User user = User.builder()
                .id(UUID.randomUUID())
                .email("user@example.com")
                .displayName("User")
                .role(Role.USER)
                .isActive(true)
                .build();
        String rawToken = "expired-token";
        RefreshToken stored = RefreshToken.builder()
                .id(UUID.randomUUID())
                .user(user)
                .tokenHash(TokenHashUtils.sha256Hex(rawToken))
                .expiresAt(OffsetDateTime.now().minusMinutes(1))
                .build();
        when(refreshTokenRepository.findByTokenHashWithUser(stored.getTokenHash()))
                .thenReturn(Optional.of(stored));

        AppException ex = assertThrows(AppException.class,
                () -> authService.refresh(new RefreshTokenRequest(rawToken)));

        assertEquals(ErrorCode.REFRESH_TOKEN_EXPIRED, ex.getErrorCode());
        assertNotNull(stored.getRevokedAt());
        verify(refreshTokenRepository).save(stored);
    }

    @Test
    void logout_revokesTokenOwnedByCurrentUser() {
        UUID userId = UUID.randomUUID();
        User user = User.builder().id(userId).email("u@example.com").displayName("U").role(Role.USER).isActive(true).build();
        String rawToken = "logout-token";
        RefreshToken stored = RefreshToken.builder()
                .id(UUID.randomUUID())
                .user(user)
                .tokenHash(TokenHashUtils.sha256Hex(rawToken))
                .expiresAt(OffsetDateTime.now().plusDays(1))
                .build();
        when(refreshTokenRepository.findByTokenHashWithUser(stored.getTokenHash()))
                .thenReturn(Optional.of(stored));

        authService.logout(userId, new LogoutRequest(rawToken));

        assertNotNull(stored.getRevokedAt());
        verify(refreshTokenRepository).save(stored);
    }

    @Test
    void getCurrentUser_returnsProfileForActiveUser() {
        UUID userId = UUID.randomUUID();
        User user = User.builder()
                .id(userId)
                .email("me@example.com")
                .displayName("Me")
                .role(Role.ADMIN)
                .isActive(true)
                .build();
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));

        UserProfileResponse profile = authService.getCurrentUser(userId);

        assertEquals(userId, profile.getId());
        assertEquals("me@example.com", profile.getEmail());
        assertEquals(Role.ADMIN, profile.getRole());
    }
}
