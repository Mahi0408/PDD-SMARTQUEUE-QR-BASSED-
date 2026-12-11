package com.smartqueue.service;

import com.smartqueue.dto.DashboardDTO;
import com.smartqueue.entity.*;
import com.smartqueue.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class OwnerDashboardService {

    private final QueueRepository queueRepository;
    private final TokenRepository tokenRepository;
    private final DashboardStatsRepository dashboardStatsRepository;

    public DashboardDTO getDashboardStats(String businessId) {
        log.info("Fetching dashboard stats for businessId: {}", businessId);
        
        DashboardStats stats = dashboardStatsRepository.findByBusinessIdAndDate(businessId, LocalDate.now())
                .orElse(DashboardStats.builder()
                        .businessId(businessId)
                        .date(LocalDate.now())
                        .build());
                        
        List<Queue> queues = queueRepository.findByBusinessId(businessId);
        
        int totalWaiting = 0;
        int activeQueues = 0;
        
        for (Queue q : queues) {
            if (com.smartqueue.enums.QueueStatus.ACTIVE.equals(q.getStatus())) {
                activeQueues++;
                totalWaiting += tokenRepository.findByQueueIdAndStatus(q.getId(), com.smartqueue.enums.TokenStatus.WAITING).size();
            }
        }
        
        // Recovery queue count is pulled from daily stats for now
        
        return DashboardDTO.builder()
                .activeQueuesCount(activeQueues)
                .customersWaiting(totalWaiting)
                .completedToday(stats.getTotalCompleted())
                .averageWaitingTime(stats.getAverageWaitingTimeMinutes())
                .lateArrivals(stats.getLateArrivals())
                .recoveryQueueCount(stats.getTotalRecoveries()) // using stats or real-time count
                .build();
    }
}
