package com.smartqueue.entity;

import com.smartqueue.enums.QueueStatus;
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
@Document(collection = "queues")
public class Queue {
    @Id
    private String id;
    
    private String queueId;
    private String businessId; // References Business id
    private String ownerId; // References Owner id
    
    private String name;
    private String description;
    
    private QueueStatus status; // DRAFT, ACTIVE, PAUSED, CLOSED, INACTIVE
    
    private Integer maximumCapacity;
    private Integer averageServiceTime; // in minutes
    
    private String startTime; // Format: "09:00"
    private String endTime; // Format: "17:00"
    
    private Boolean priorityEnabled;
    private String instructions;
    
    private String currentTokenId;
    private Integer currentTokenNumber;
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
