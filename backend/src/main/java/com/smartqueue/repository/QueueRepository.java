package com.smartqueue.repository;

import com.smartqueue.entity.Queue;
import com.smartqueue.enums.QueueStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface QueueRepository extends MongoRepository<Queue, String> {
    Optional<Queue> findByQueueId(String queueId);
    List<Queue> findByBusinessId(String businessId);
    List<Queue> findByBusinessIdAndStatus(String businessId, QueueStatus status);
    boolean existsByBusinessIdAndName(String businessId, String name);
}
