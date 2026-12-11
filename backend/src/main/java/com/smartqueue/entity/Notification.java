package com.smartqueue.entity;

import com.fasterxml.jackson.annotation.JsonProperty;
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
@Document(collection = "notifications")
public class Notification {
    @Id
    private String id;
    
    private String ownerId; // Which owner receives this
    private String businessId;
    
    private String type; // CUSTOMER_JOINED, CANCELLED, RECOVERY, QUEUE_FULL
    private String title;
    private String message;
    
    @JsonProperty("isRead")
    private boolean isRead;
    private LocalDateTime createdAt;
}
