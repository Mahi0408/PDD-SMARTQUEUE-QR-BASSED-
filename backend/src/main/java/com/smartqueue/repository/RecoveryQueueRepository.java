package com.smartqueue.repository;

import com.smartqueue.entity.RecoveryQueue;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RecoveryQueueRepository extends MongoRepository<RecoveryQueue, String> {
    List<RecoveryQueue> findByQueueId(String queueId);
    List<RecoveryQueue> findByCustomerId(String customerId);
}
