package com.smartqueue.repository;

import com.smartqueue.entity.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByOwnerIdOrderByCreatedAtDesc(String ownerId);
    List<Notification> findByOwnerIdAndIsReadFalse(String ownerId);
    void deleteByCreatedAtBefore(LocalDateTime time);
}
