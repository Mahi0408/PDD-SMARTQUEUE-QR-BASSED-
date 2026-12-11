package com.smartqueue.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class QueueCardDTO {
    private String queueId;
    private String queueName;
    private String status;
    private int customersWaiting;
    private int currentServingToken;
    private int estimatedWaitingTime;
    
    private List<ActiveCustomerDTO> customers;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ActiveCustomerDTO {
        private String tokenId;
        private int tokenNumber;
        private String customerName;
        private String joinedTime; // ISO format string
        private int estimatedWaitMinutes;
        private String status;
        private int queuePosition;
        
        @JsonProperty("isWalkIn")
        private boolean isWalkIn;
    }
}
