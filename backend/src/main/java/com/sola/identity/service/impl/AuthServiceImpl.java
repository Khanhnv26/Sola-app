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
    private final JwtUtils jwtUtils;
    private final JwtProperties jwtProperties;

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.getEmail());
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }

        String trimmedDisplayName = request.getDisplayName().trim();
        if (trimmedDisplayName.length() < 2) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Display name must be between 2 and 100 characters.");
        }

        User newUser = User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .displayName(trimmedDisplayName)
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
        String tokenHash = TokenHashUtils.sha256Hex(request.getRefreshToken().trim());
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
        String tokenHash = TokenHashUtils.sha256Hex(request.getRefreshToken().trim());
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
        String accessToken = jwtUtils.generateAccessToken(user);
        String rawRefreshToken = TokenHashUtils.generateOpaqueToken();
        String refreshTokenHash = TokenHashUtils.sha256Hex(rawRefreshToken);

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
                .expiresInSeconds(jwtUtils.getAccessTokenExpirationSeconds())
                .user(UserProfileResponse.from(user))
                .build();
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
