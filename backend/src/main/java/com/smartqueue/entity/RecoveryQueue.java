package com.smartqueue.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "recovery_queues")
public class RecoveryQueue {
    @Id
    private String id;
    
    private String queueId;
    private String customerId;
    
    private int gracePeriod; // in minutes
    private int rejoinPosition;
    
    private String status; // e.g. PENDING, REJOINED, EXPIRED
}
