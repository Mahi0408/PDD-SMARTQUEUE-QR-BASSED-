package com.smartqueue.dto;

import com.smartqueue.enums.CustomerType;
import com.smartqueue.enums.QueueStatus;
import com.smartqueue.enums.TokenStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

public class QueueDTOs {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QueueCreateRequest {
        @NotBlank(message = "Business ID is required")
        private String businessId;
        @NotBlank(message = "Queue name is required")
        private String name;
        private String description;
        @Min(value = 1, message = "Maximum capacity must be at least 1")
        private Integer maximumCapacity;
        @Min(value = 1, message = "Average service time must be at least 1 minute")
        private Integer averageServiceTime;
        private String startTime;
        private String endTime;
        private Boolean priorityEnabled;
        private String instructions;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QueueUpdateRequest {
        @NotBlank(message = "Queue name is required")
        private String name;
        private String description;
        @NotNull(message = "Maximum capacity is required")
        @Min(value = 1, message = "Maximum capacity must be at least 1")
        private Integer maximumCapacity;
        @NotNull(message = "Average service time is required")
        @Min(value = 1, message = "Average service time must be at least 1 minute")
        private Integer averageServiceTime;
        private String startTime;
        private String endTime;
        private Boolean priorityEnabled;
        private String instructions;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QueueResponse {
        private String id;
        private String queueId;
        private String businessId;
        private String name;
        private String description;
        private QueueStatus status;
        private Integer maximumCapacity;
        private Integer averageServiceTime;
        private String startTime;
        private String endTime;
        private Boolean priorityEnabled;
        private String instructions;
        private LocalDateTime createdAt;
        private LocalDateTime updatedAt;
        
        // Dynamic stats
        private Integer customersWaiting;
        private Integer estimatedWaitingTime;
        private String currentTokenId;
        private String currentTokenNumber;
    }
    
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActiveQueueResponse {
        private String queueId;
        private String queueName;
        private QueueStatus status;
        private Integer customersWaiting;
        private Integer estimatedWaitingTime;
        private TokenResponse currentServingToken;
        private List<TokenResponse> customers;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TokenResponse {
        private String id;
        private String tokenId;
        private String displayTokenNumber;
        private String queueId;
        private String queueName;
        private String businessName;
        private String customerName;
        private CustomerType customerType;
        private TokenStatus status;
        private Integer position;
        private Integer estimatedWaitingTime;
        private LocalDateTime joinedAt;
        private LocalDateTime calledAt;
        private LocalDateTime serviceStartedAt;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class QueueActionRequest {
        private String reason;
    }
}
