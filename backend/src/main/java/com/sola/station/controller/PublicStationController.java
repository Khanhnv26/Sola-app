package com.sola.station.controller;

import com.sola.common.dto.ApiResponse;
import com.sola.common.dto.PageResponse;
import com.sola.station.dto.response.AmbientSoundResponse;
import com.sola.station.dto.response.StationDetailResponse;
import com.sola.station.dto.response.StationSummaryResponse;
import com.sola.station.service.StationQueryService;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Validated
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/public")
public class PublicStationController {

    private final StationQueryService stationQueryService;

    @GetMapping("/ambient-sounds")
    public ApiResponse<List<AmbientSoundResponse>> listAmbientSounds() {
        return ApiResponse.success(stationQueryService.listActiveAmbientSounds());
    }

    @GetMapping("/stations/featured")
    public ApiResponse<List<StationSummaryResponse>> listFeaturedStations() {
        return ApiResponse.success(stationQueryService.listFeaturedStations());
    }

    @GetMapping("/stations/discover")
    public ApiResponse<PageResponse<StationSummaryResponse>> discoverStations(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "12") @Min(1) @Max(50) int size
    ) {
        return ApiResponse.success(stationQueryService.discoverStations(category, q, page, size));
    }

    @GetMapping("/stations/{slug}")
    public ApiResponse<StationDetailResponse> getStationBySlug(@PathVariable String slug) {
        return ApiResponse.success(stationQueryService.getPublicStationBySlug(slug));
    }




}
