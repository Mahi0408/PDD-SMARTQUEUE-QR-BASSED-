package com.smartqueue.dto;

import com.smartqueue.enums.QRCodeType;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PublicQRCodeResponse {
    private QRCodeType type;
    private String publicIdentifier;
    
    private String businessId;
    private String businessName;
    private String businessCategory;
    private String businessStatus;
    
    private String queueId;
    private String queueName;
    private String queueStatus;
    
    private Integer currentWaitingCount;
    private Integer estimatedWaitingTime;
    
    private String qrStatus;
}
