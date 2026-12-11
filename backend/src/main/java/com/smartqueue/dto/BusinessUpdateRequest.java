package com.smartqueue.dto;

import com.smartqueue.entity.BusinessAddress;
import com.smartqueue.entity.BusinessTiming;
import com.smartqueue.entity.SocialLinks;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import lombok.Data;

@Data
public class BusinessUpdateRequest {
    private String businessName;
    private String businessCategory;
    private String description;
    
    private String gstNumber;
    private String registrationNumber;
    @Email(message = "Invalid business email format")
    private String businessEmail;
    private String businessPhone;
    private String alternativePhone;
    private String website;
    
    private BusinessAddress address;
    
    private BusinessTiming timings;
    private SocialLinks socialLinks;
    
    @Min(value = 1, message = "Maximum queue capacity must be at least 1")
    private Integer maximumQueueCapacity;
    @Min(value = 1, message = "Default service time must be at least 1 minute")
    private Integer defaultServiceTime;
}
