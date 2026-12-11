package com.smartqueue.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "dashboard_stats")
public class DashboardStats {
    @Id
    private String id;
    
    private String businessId;
    private LocalDate date;
    
    private int totalCompleted;
    private int totalWalkIns;
    private int totalRecoveries;
    private long averageWaitingTimeMinutes;
    private int lateArrivals;
}
