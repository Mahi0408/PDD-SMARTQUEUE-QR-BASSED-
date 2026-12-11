package com.smartqueue.repository;

import com.smartqueue.entity.QueueHistory;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface QueueHistoryRepository extends MongoRepository<QueueHistory, String> {
    List<QueueHistory> findByBusinessId(String businessId);
    List<QueueHistory> findByQueueId(String queueId);
    List<QueueHistory> findByCustomerId(String customerId);
    void deleteByCompletionTimeBefore(LocalDateTime time);
    void deleteByBusinessId(String businessId);
}
