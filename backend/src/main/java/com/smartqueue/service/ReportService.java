package com.smartqueue.service;

import com.smartqueue.entity.QueueHistory;
import com.smartqueue.repository.QueueHistoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ReportService {

    private final QueueHistoryRepository queueHistoryRepository;

    public Map<String, Object> getDailyReport(String businessId) {
        if (businessId == null || businessId.isBlank()) {
            throw new IllegalArgumentException("Business ID is required.");
        }
        LocalDate today = LocalDate.now();
        List<QueueHistory> fetched = queueHistoryRepository.findByBusinessId(businessId);
        List<QueueHistory> allHistory = fetched != null ? fetched : Collections.emptyList();
        List<QueueHistory> todayHistory = allHistory.stream()
                .filter(h -> h.getCompletionTime() != null && h.getCompletionTime().toLocalDate().equals(today))
                .toList();

        long totalServed = todayHistory.stream().filter(h -> "COMPLETED".equals(h.getStatus())).count();
        long totalCancelled = todayHistory.stream().filter(h -> !"COMPLETED".equals(h.getStatus())).count();
        long walkInCount = todayHistory.stream().filter(QueueHistory::isWalkIn).count();
        long onlineCount = todayHistory.size() - walkInCount;
        double avgWaitMinutes = todayHistory.stream()
                .mapToLong(QueueHistory::getWaitingTimeMinutes)
                .average()
                .orElse(0.0);

        Map<String, Object> report = new HashMap<>();
        report.put("businessId", businessId);
        report.put("date", today.toString());
        report.put("totalRecords", todayHistory.size());
        report.put("totalServed", totalServed);
        report.put("totalCancelled", totalCancelled);
        report.put("walkInCount", walkInCount);
        report.put("onlineCount", onlineCount);
        report.put("averageWaitMinutes", Math.round(avgWaitMinutes * 10.0) / 10.0);
        return report;
    }
}
