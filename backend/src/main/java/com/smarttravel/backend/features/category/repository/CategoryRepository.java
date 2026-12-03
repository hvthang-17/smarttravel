package com.smarttravel.backend.features.category.repository;

import com.smarttravel.backend.features.category.domain.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select e from Category e where e.id = :id")
    Optional<Category> lockForUpdate(Long id);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_READ)
    @org.springframework.data.jpa.repository.Query("select c from Category c where c.id = :id")
    Optional<Category> lockForPlanningValidation(Long id);

    Optional<Category> findByCode(String code);
    Optional<Category> findByCodeIgnoreCase(String code);
    Optional<Category> findByName(String name);
    Optional<Category> findByNameIgnoreCase(String name);
    Optional<Category> findBySlug(String slug);
    boolean existsByCode(String code);
    boolean existsBySlug(String slug);
    List<Category> findAllByOrderByDisplayOrderAsc();
}
