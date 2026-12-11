package com.smartqueue.repository;

import com.smartqueue.entity.OTPVerification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface OTPVerificationRepository extends MongoRepository<OTPVerification, String> {
    Optional<OTPVerification> findByEmail(String email);
}
