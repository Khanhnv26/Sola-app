package com.sola.common.enums;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

@Getter
@RequiredArgsConstructor
public enum ErrorCode {

    SUCCESS(HttpStatus.OK, "OK"),
    VALIDATION_ERROR(HttpStatus.BAD_REQUEST, "Invalid request parameters."),
    NOT_FOUND(HttpStatus.NOT_FOUND, "Resource not found."),
    STATION_NOT_FOUND(HttpStatus.NOT_FOUND, "Station not found or is currently hidden."),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "Internal server error. Please try again later.");

    private final HttpStatus httpStatus;
    private final String defaultMessage;
}
