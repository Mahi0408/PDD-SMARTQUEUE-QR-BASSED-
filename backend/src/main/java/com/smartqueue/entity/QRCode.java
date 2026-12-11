package com.smartqueue.entity;

import com.smartqueue.enums.QRCodeStatus;
import com.smartqueue.enums.QRCodeType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.index.CompoundIndexes;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "qr_codes")
@CompoundIndexes({
    @CompoundIndex(name = "biz_type_status_idx", def = "{'businessId': 1, 'type': 1, 'status': 1}"),
    @CompoundIndex(name = "queue_type_status_idx", def = "{'queueId': 1, 'type': 1, 'status': 1}")
})
public class QRCode {
    @Id
    private String id;
    
    @Indexed(unique = true)
    private String publicIdentifier; // Cryptographically random secure identifier
    
    @Indexed
    private String qrId; // Human readable display ID
    
    private QRCodeType type; // SHOP, QUEUE
    
    private String businessId; // References Business id
    private String queueId; // Nullable if SHOP QR
    
    private QRCodeStatus status; // ACTIVE, INACTIVE, REVOKED
    private Integer version;
    
    private String qrImageUrl; // URL/path where the actual image is stored
    
    private String createdBy; // References Owner id
    
    private LocalDateTime lastRegeneratedAt;
    private LocalDateTime deactivatedAt;
    
    @CreatedDate
    private LocalDateTime createdAt;
    
    @LastModifiedDate
    private LocalDateTime updatedAt;
}
