package com.smartqueue.entity;

import com.smartqueue.enums.CustomerType;
import com.smartqueue.enums.TokenStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "tokens")
public class Token {
    @Id
    private String id;
    
    private String tokenId;
    private String displayTokenNumber; // e.g. GEN-001
    
    private String businessId;
    private String queueId;
    private String customerId; // Nullable if WALK_IN
    
    private String customerName;
    private String customerPhone;
    
    private CustomerType customerType; // ONLINE, WALK_IN, RECOVERY
    private TokenStatus status; // WAITING, CALLED, SERVING, HOLD, COMPLETED, SKIPPED, CANCELLED, RECOVERY
    
    private Integer position;
    private String priority; // NORMAL, PRIORITY, EMERGENCY
    
    private LocalDateTime joinedAt;
    private LocalDateTime calledAt;
    private LocalDateTime serviceStartedAt;
    private LocalDateTime completedAt;
    private LocalDateTime skippedAt;
    private LocalDateTime cancelledAt;
    private LocalDateTime holdAt;
    
    // Future exit functionality
    private LocalDateTime exitTime;
    private String exitReason;
    private String exitType;
    
    private Integer estimatedWaitingTime; // in minutes
    
    private Integer recallCount;
    private LocalDateTime lastRecallAt;
    
    private String createdBy; // e.g. "OWNER" or "CUSTOMER"
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
