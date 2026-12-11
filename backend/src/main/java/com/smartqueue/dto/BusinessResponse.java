package com.smartqueue.dto;

import com.smartqueue.entity.BusinessAddress;
import com.smartqueue.entity.BusinessStatus;
import com.smartqueue.entity.BusinessTiming;
import com.smartqueue.entity.GeoLocation;
import com.smartqueue.entity.SocialLinks;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class BusinessResponse {
    private String id;
    private String businessId;
    private String ownerId;
    
    private String businessName;
    private String businessCategory;
    private String description;
    
    private String gstNumber;
    private String registrationNumber;
    private String businessEmail;
    private String businessPhone;
    private String alternativePhone;
    private String website;
    
    private BusinessAddress address;
    private GeoLocation location;
    private BusinessTiming timings;
    private SocialLinks socialLinks;
    
    private String businessLogo;
    private String businessBanner;
    private List<String> shopImages;
    
    private Integer maximumQueueCapacity;
    private Integer defaultServiceTime;
    
    private BusinessStatus status;
    private String qrIdentifier;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
