package com.smartqueue.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

public class AnalyticsDTOs {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AnalyticsOverview {
        private long totalCustomersServed;
        private double averageWaitTimeMinutes;
        private double walkInPercentage;
        private double cancellationRate;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DailyTrend {
        private String date; // YYYY-MM-DD
        private long customerCount;
        private double avgWaitTime;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AnalyticsDashboardResponse {
        private AnalyticsOverview overview;
        private List<DailyTrend> dailyTrends;
        private Map<String, Long> statusDistribution;
        private Map<String, Long> customerTypeDistribution;
    }
}
