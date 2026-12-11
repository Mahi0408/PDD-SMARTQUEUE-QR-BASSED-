package com.smartqueue.repository;

import com.smartqueue.entity.Business;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BusinessRepository extends MongoRepository<Business, String> {
    Optional<Business> findByOwnerId(String ownerId);
    Optional<Business> findByBusinessId(String businessId);
    boolean existsByOwnerId(String ownerId);
}
