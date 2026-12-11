package com.smartqueue.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "otp_verifications")
public class OTPVerification {
    @Id
    private String id;
    
    @Indexed(unique = true)
    private String email;
    
    private String otp;
    
    private LocalDateTime createdTime;
    private LocalDateTime expiryTime;
    
    private boolean verified;
    private int attempts;
}
