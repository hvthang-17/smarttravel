package com.smarttravel.backend.features.destination.repository;

import com.smarttravel.backend.features.destination.domain.Destination;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DestinationRepository extends JpaRepository<Destination, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select e from Destination e where e.id = :id")
    Optional<Destination> lockForUpdate(Long id);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_READ)
    @Query("select d from Destination d where d.id = :id")
    Optional<Destination> lockForPlanningValidation(Long id);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_READ)
    @Query("select d from Destination d join fetch d.category where d.id = :id")
    Optional<Destination> lockForPublicSelection(Long id);

    @Query("""
            select d from Destination d join fetch d.category c
            where d.status = 'ACTIVE' and c.status = 'ACTIVE' and c.code in :codes
              and (:search = '' or locate(:search, lower(d.name)) > 0 or locate(:search, lower(d.nameEn)) > 0)
              and (:min is null or coalesce(d.priceMaxVnd, d.priceMinVnd) >= :min)
              and (:max is null or coalesce(d.priceMinVnd, d.priceMaxVnd) <= :max)
            order by d.id
            """)
    org.springframework.data.domain.Slice<Destination> discover(String search, java.util.Set<String> codes,
            Long min, Long max, org.springframework.data.domain.Pageable pageable);

    @Override
    @EntityGraph(attributePaths = {"category"})
    List<Destination> findAll();

    @Override
    @EntityGraph(attributePaths = {"category"})
    Optional<Destination> findById(Long id);

    @EntityGraph(attributePaths = {"category"})
    List<Destination> findByStatus(String status);

    @Query("""
            select d from Destination d join fetch d.category c
            where d.status = 'ACTIVE' and c.status = 'ACTIVE' and c.code = :code
              and (coalesce(d.priceMaxVnd, d.priceMinVnd) is null or coalesce(d.priceMaxVnd, d.priceMinVnd) <= :budget)
            order by case when d.featuredReason is not null then 0 else 1 end,
                     coalesce(d.rating, 0) desc, coalesce(d.reviewCount, 0) desc, d.id
            """)
    List<Destination> planningCandidates(String code, long budget, org.springframework.data.domain.Pageable page);

    @Query("select count(d) from Destination d where d.category.id = :categoryId")
    long countByCategoryId(Long categoryId);

    interface CategoryCount {
        Long getCategoryId();
        long getTotal();
    }

    @Query("select d.category.id as categoryId, count(d) as total from Destination d where d.category.id in :ids group by d.category.id")
    List<CategoryCount> countForCategories(List<Long> ids);

    interface Stats {
        long getTotal();
        long getActive();
        long getInactive();
        Double getAverageRating();
    }

    @Query("""
            select count(d) as total,
                   coalesce(sum(case when d.status = 'ACTIVE' then 1 else 0 end), 0) as active,
                   coalesce(sum(case when d.status = 'INACTIVE' then 1 else 0 end), 0) as inactive,
                   avg(d.rating) as averageRating
            from Destination d
            """)
    Stats catalogStats();
}
