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
@Document(collection = "walk_in_customers")
public class WalkInCustomer {
    @Id
    private String id;
    
    private String businessId;
    private String queueId;
    
    private String customerName;
    private String phoneNumber;
    private String reason;
    private String priority; // NORMAL, VIP, EMERGENCY
    
    private String tokenId; // Maps to the token created in Token collection
    
    private LocalDateTime createdAt;
}
