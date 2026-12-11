package com.smartqueue.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardDTO {
    private int customersWaiting;
    private int currentServingToken;
    private int completedToday;
    private long averageWaitingTime;
    private int lateArrivals;
    private int recoveryQueueCount;
    private int activeQueuesCount;
    private List<QueueCardDTO> activeQueues;
}
