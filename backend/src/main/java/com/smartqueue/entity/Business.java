package com.smartqueue.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "businesses")
public class Business {
    @Id
    private String id;
    
    private String businessId;
    private String ownerId; // References Owner id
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
    private Integer defaultServiceTime; // in minutes
    
    private BusinessStatus status;
    private String qrIdentifier;
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
