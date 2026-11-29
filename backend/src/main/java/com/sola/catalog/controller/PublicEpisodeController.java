package com.sola.catalog.controller;

import com.sola.catalog.dto.response.EpisodeResponse;
import com.sola.catalog.service.EpisodeQueryService;
import com.sola.common.dto.ApiResponse;
import com.sola.common.dto.PageResponse;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/public/episodes")
public class PublicEpisodeController {

    private final EpisodeQueryService episodeQueryService;

    @GetMapping
    public ApiResponse<PageResponse<EpisodeResponse>> listPublicEpisodes(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(50) int size
    ) {
        return ApiResponse.success(episodeQueryService.searchPublicEpisodes(q, page, size));
    }
}
