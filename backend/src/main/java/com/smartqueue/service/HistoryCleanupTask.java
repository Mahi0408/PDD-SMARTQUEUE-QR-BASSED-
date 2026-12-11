package com.smartqueue.service;

import com.smartqueue.entity.QueueHistory;
import com.smartqueue.repository.QueueHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class HistoryCleanupTask {

    private final QueueHistoryRepository queueHistoryRepository;

    // Runs every day at 2 AM
    @Scheduled(cron = "0 0 2 * * ?")
    public void cleanupOldHistory() {
        log.info("Running scheduled task to cleanup old queue history...");
        LocalDateTime threeDaysAgo = LocalDateTime.now().minusDays(3);
        
        List<QueueHistory> allHistory = queueHistoryRepository.findAll();
        List<QueueHistory> toDelete = allHistory.stream()
                .filter(history -> history.getCompletionTime() != null && history.getCompletionTime().isBefore(threeDaysAgo))
                .collect(Collectors.toList());
                
        if (!toDelete.isEmpty()) {
            queueHistoryRepository.deleteAll(toDelete);
            log.info("Deleted {} old history records.", toDelete.size());
        } else {
            log.info("No old history records to delete.");
        }
    }
}
