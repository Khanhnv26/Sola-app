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
