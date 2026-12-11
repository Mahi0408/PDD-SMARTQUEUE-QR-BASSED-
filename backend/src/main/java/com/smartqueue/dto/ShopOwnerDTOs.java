package com.smartqueue.dto;

import com.smartqueue.entity.ShopCategory;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

public class ShopOwnerDTOs {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ShopOwnerRegistrationRequest {
        @NotBlank(message = "Owner Name is required")
        private String ownerName;

        @NotBlank(message = "Shop Name is required")
        private String shopName;

        @NotBlank(message = "Email is required")
        @Email(message = "Invalid email format")
        private String email;

        @NotBlank(message = "Password is required")
        private String password;

        @NotBlank(message = "Public Phone Number is required")
        private String publicPhoneNumber;

        @NotBlank(message = "Text Address is required")
        private String textAddress;

        @NotNull(message = "Shop Category is required")
        private ShopCategory shopCategory;
    }
}
