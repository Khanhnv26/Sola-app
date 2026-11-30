package com.sola.common.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    SUCCESS(HttpStatus.OK, "OK"),
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Invalid request parameters."),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "Unauthorized access."),
    FORBIDDEN(HttpStatus.FORBIDDEN, "Forbidden access."),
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
