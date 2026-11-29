package com.sola.station.service;

import com.sola.common.dto.PageResponse;
import com.sola.station.dto.response.AmbientSoundResponse;
import com.sola.station.dto.response.StationDetailResponse;
import com.sola.station.dto.response.StationSummaryResponse;

import java.util.List;

public interface StationQueryService {
    List<AmbientSoundResponse> listActiveAmbientSounds();
    List<StationSummaryResponse> listFeaturedStations();
    PageResponse<StationSummaryResponse> discoverStations(String category, String q, int page, int size);
    StationDetailResponse getPublicStationBySlug(String slug);
}
