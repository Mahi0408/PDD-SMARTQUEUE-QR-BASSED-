package com.smartqueue.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

public class DashboardDTOs {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CustomerActiveTokenDTO {
        private String id;
        private String tokenId;
        private String status;
        private String businessName;
        private String queueName;
        private int myTokenNumber;
        private int currentServing;
        private int estWaitTime;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class NearbyBusinessDTO {
        private String id;
        private String name;
        private String category;
        private String address;
        private int openQueues;
        private String distance;
        private String openingTime;
        private String closingTime;
        private String contactDetails;
        
        @JsonProperty("isActive")
        private boolean isActive;
        
        private Double latitude;
        private Double longitude;
        private String googleMapsUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OwnerQueueDTO {
        private String id;
        private String name;
        private String status;
        private int currentToken;
        private int totalWaiting;
        private int estWaitTime;
        private List<TokenInfo> recentTokens;

        @Data
        @Builder
        @NoArgsConstructor
        @AllArgsConstructor
        public static class TokenInfo {
            private int number;
            private String name;
            private String status;
        }
    }
}
