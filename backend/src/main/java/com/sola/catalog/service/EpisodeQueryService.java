package com.sola.catalog.service;

import com.sola.catalog.dto.response.EpisodeResponse;
import com.sola.common.dto.PageResponse;

public interface EpisodeQueryService {

    PageResponse<EpisodeResponse> searchPublicEpisodes(String q, int page, int size);
}
