package com.smartqueue.dto;

import com.smartqueue.enums.QRCodeStatus;
import com.smartqueue.enums.QRCodeType;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class QRCodeResponse {
    private String qrId;
    private QRCodeType type;
    private String publicIdentifier;
    
    private String businessId;
    private String queueId;
    
    private String businessName;
    private String queueName;
    
    private QRCodeStatus status;
    private Integer version;
    private String qrImageUrl;
    
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
