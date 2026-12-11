package com.smartqueue.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "queue_history")
public class QueueHistory {
    @Id
    private String id;
    
    private String businessId;
    private String businessName;
    private String customerId;
    private String customerName;
    private String tokenId; // Original token ID
    private int tokenNumber;
    private String queueId;
    private String queueName;
    
    private LocalDateTime joinedTime;
    private LocalDateTime completionTime;
    private long waitingTimeMinutes;
    
    private String status; // COMPLETED, CANCELLED
    private boolean isWalkIn;
    private boolean isRecovery;
}
