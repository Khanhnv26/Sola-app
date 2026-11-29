package com.sola.catalog.repository;

import com.sola.catalog.entity.Episode;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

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
}
