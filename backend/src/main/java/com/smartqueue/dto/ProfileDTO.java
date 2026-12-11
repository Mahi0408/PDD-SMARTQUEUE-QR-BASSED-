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
public class ProfileDTO {
    private String ownerName;
    private String email;
    private String phone;
    private String address;
    private String businessId;
    private String businessName;
    private String profilePictureUrl;
    
    private boolean emailNotifications;
    private boolean smsNotifications;
    
    private String startTime;
    private String closeTime;
    private String description;
    
    private List<String> shopImages;
}
