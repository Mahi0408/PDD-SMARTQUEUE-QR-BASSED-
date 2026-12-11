package com.smartqueue.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import jakarta.validation.constraints.NotBlank;

public class ShopOwnerAccessDTOs {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CustomerProfileDTO {
        private String id;
        private String name;
        private String username;
        private String email;
        private String gender;
        private Integer age;
        private String phoneNumber;
        private String accessibilityNeeds;
        private Boolean isVerified;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class MessageRequestDTO {
        @NotBlank(message = "Message content is required")
        private String message;
    }
}
