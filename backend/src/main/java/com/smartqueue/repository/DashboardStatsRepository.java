package com.smartqueue.repository;

import com.smartqueue.entity.DashboardStats;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface DashboardStatsRepository extends MongoRepository<DashboardStats, String> {
    Optional<DashboardStats> findByBusinessIdAndDate(String businessId, LocalDate date);
}
