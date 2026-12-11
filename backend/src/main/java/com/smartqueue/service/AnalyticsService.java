package com.smartqueue.service;

import com.smartqueue.dto.AnalyticsDTOs.*;
import com.smartqueue.entity.QueueHistory;
import com.smartqueue.repository.QueueHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class AnalyticsService {

    private final QueueHistoryRepository queueHistoryRepository;

    public AnalyticsDashboardResponse getAnalyticsDashboard(String businessId, String ownerId) {
        // Fetch all history for this business
        List<QueueHistory> history = queueHistoryRepository.findByBusinessId(businessId);
        
        long totalCustomers = history.size();
        
        long completedCustomers = history.stream().filter(h -> "COMPLETED".equals(h.getStatus())).count();
        long cancelledCustomers = history.stream().filter(h -> !"COMPLETED".equals(h.getStatus())).count();
        long walkInCustomers = history.stream().filter(QueueHistory::isWalkIn).count();
        long onlineCustomers = totalCustomers - walkInCustomers;

        double avgWaitTime = history.stream()
                .mapToLong(QueueHistory::getWaitingTimeMinutes)
                .average()
                .orElse(0.0);
        
        double walkInPercentage = totalCustomers > 0 ? ((double) walkInCustomers / totalCustomers) * 100 : 0.0;
        double cancellationRate = totalCustomers > 0 ? ((double) cancelledCustomers / totalCustomers) * 100 : 0.0;

        AnalyticsOverview overview = AnalyticsOverview.builder()
                .totalCustomersServed(totalCustomers)
                .averageWaitTimeMinutes(Math.round(avgWaitTime * 10.0) / 10.0)
                .walkInPercentage(Math.round(walkInPercentage * 10.0) / 10.0)
                .cancellationRate(Math.round(cancellationRate * 10.0) / 10.0)
                .build();

        // Calculate Daily Trends
        Map<String, List<QueueHistory>> groupedByDate = history.stream()
                .filter(h -> h.getJoinedTime() != null)
                .collect(Collectors.groupingBy(
                        h -> h.getJoinedTime().format(DateTimeFormatter.ofPattern("yyyy-MM-dd"))
                ));

        List<DailyTrend> dailyTrends = groupedByDate.entrySet().stream()
                .map(entry -> {
                    long count = entry.getValue().size();
                    double avgTime = entry.getValue().stream()
                            .mapToLong(QueueHistory::getWaitingTimeMinutes)
                            .average()
                            .orElse(0.0);
                    return DailyTrend.builder()
                            .date(entry.getKey())
                            .customerCount(count)
                            .avgWaitTime(Math.round(avgTime * 10.0) / 10.0)
                            .build();
                })
                .sorted(Comparator.comparing(DailyTrend::getDate))
                .collect(Collectors.toList());

        // Status Distribution
        Map<String, Long> statusDistribution = new HashMap<>();
        statusDistribution.put("Completed", completedCustomers);
        statusDistribution.put("Cancelled / Skipped", cancelledCustomers);

        // Customer Type Distribution
        Map<String, Long> customerTypeDistribution = new HashMap<>();
        customerTypeDistribution.put("Walk-In", walkInCustomers);
        customerTypeDistribution.put("Online", onlineCustomers);

        return AnalyticsDashboardResponse.builder()
                .overview(overview)
                .dailyTrends(dailyTrends)
                .statusDistribution(statusDistribution)
                .customerTypeDistribution(customerTypeDistribution)
                .build();
    }
}
