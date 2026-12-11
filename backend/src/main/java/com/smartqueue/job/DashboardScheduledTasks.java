package com.smartqueue.job;

import com.smartqueue.repository.NotificationRepository;
import com.smartqueue.repository.QueueHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Slf4j
@Component
@RequiredArgsConstructor
public class DashboardScheduledTasks {

    private final QueueHistoryRepository queueHistoryRepository;
    private final NotificationRepository notificationRepository;

    // Run every 48 hours to clean up old history.
    // FixedRate is in milliseconds. 48 hours = 48 * 60 * 60 * 1000 = 172800000 ms
    @Scheduled(fixedRate = 172800000)
    public void cleanupQueueHistory() {
        log.info("Running scheduled cleanup for Queue History...");
        LocalDateTime threshold = LocalDateTime.now().minusHours(48);
        queueHistoryRepository.deleteByCompletionTimeBefore(threshold);
        log.info("Queue History cleanup completed.");
    }
    
    // Optionally clean up notifications older than 7 days
    @Scheduled(cron = "0 0 0 * * ?") // Every day at midnight
    public void cleanupOldNotifications() {
        log.info("Running scheduled cleanup for Old Notifications...");
        LocalDateTime threshold = LocalDateTime.now().minusDays(7);
        notificationRepository.deleteByCreatedAtBefore(threshold);
        log.info("Old Notifications cleanup completed.");
    }
}
