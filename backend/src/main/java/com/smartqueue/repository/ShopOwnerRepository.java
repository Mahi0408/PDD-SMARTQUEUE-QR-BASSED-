package com.smartqueue.repository;

import com.smartqueue.entity.ShopOwner;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ShopOwnerRepository extends MongoRepository<ShopOwner, String> {
    Optional<ShopOwner> findByEmail(String email);
    boolean existsByEmail(String email);
}
