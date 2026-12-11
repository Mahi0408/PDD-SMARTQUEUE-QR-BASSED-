package com.smartqueue.service;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.smartqueue.dto.PublicQRCodeResponse;
import com.smartqueue.dto.QRCodeResponse;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.QRCode;
import com.smartqueue.entity.Queue;
import com.smartqueue.enums.QRCodeStatus;
import com.smartqueue.enums.QRCodeType;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.QRCodeRepository;
import com.smartqueue.repository.QueueRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.awt.image.BufferedImage;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class QRCodeService {

    private final QRCodeRepository qrCodeRepository;
    private final BusinessRepository businessRepository;
    private final QueueRepository queueRepository;
    private final QRCodeStorageService qrCodeStorageService;

    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    public QRCodeResponse generateShopQRCode(String ownerId) {
        Business business = businessRepository.findByOwnerId(ownerId)
                .stream().findFirst()
                .orElseThrow(() -> new RuntimeException("Business not found for owner"));

        qrCodeRepository.findByBusinessIdAndTypeAndStatus(business.getId(), QRCodeType.SHOP, QRCodeStatus.ACTIVE)
                .ifPresent(qr -> {
                    throw new RuntimeException("An active Shop QR code already exists.");
                });

        return createQRCodeRecord(ownerId, business, null, QRCodeType.SHOP, 1);
    }

    public QRCodeResponse generateQueueQRCode(String ownerId, String queueId) {
        Business business = businessRepository.findByOwnerId(ownerId)
                .stream().findFirst()
                .orElseThrow(() -> new RuntimeException("Business not found for owner"));

        Queue queue = queueRepository.findById(queueId)
                .orElseThrow(() -> new RuntimeException("Queue not found"));

        if (!queue.getBusinessId().equals(business.getId())) {
            throw new RuntimeException("Queue does not belong to this business");
        }

        qrCodeRepository.findByQueueIdAndTypeAndStatus(queue.getId(), QRCodeType.QUEUE, QRCodeStatus.ACTIVE)
                .ifPresent(qr -> {
                    throw new RuntimeException("An active Queue QR code already exists.");
                });

        return createQRCodeRecord(ownerId, business, queue, QRCodeType.QUEUE, 1);
    }
    
    private QRCodeResponse createQRCodeRecord(String ownerId, Business business, Queue queue, QRCodeType type, int version) {
        String publicIdentifier = generatePublicIdentifier();
        
        while(qrCodeRepository.existsByPublicIdentifier(publicIdentifier)) {
            publicIdentifier = generatePublicIdentifier();
        }
        
        String qrContent = frontendUrl + "/q/" + publicIdentifier;
        String qrImageUrl = null;
        
        try {
            QRCodeWriter qrCodeWriter = new QRCodeWriter();
            BitMatrix bitMatrix = qrCodeWriter.encode(qrContent, BarcodeFormat.QR_CODE, 1024, 1024);
            BufferedImage image = MatrixToImageWriter.toBufferedImage(bitMatrix);
            qrImageUrl = qrCodeStorageService.storeQRCodeImage(image, publicIdentifier);
        } catch (Exception e) {
            log.error("Failed to generate QR Code image", e);
            throw new RuntimeException("Failed to generate QR Code image", e);
        }

        QRCode qrCode = QRCode.builder()
                .publicIdentifier(publicIdentifier)
                .qrId("QR-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .type(type)
                .businessId(business.getId())
                .queueId(queue != null ? queue.getId() : null)
                .status(QRCodeStatus.ACTIVE)
                .version(version)
                .qrImageUrl(qrImageUrl)
                .createdBy(ownerId)
                .build();
                
        qrCode = qrCodeRepository.save(qrCode);
        return mapToResponse(qrCode, business, queue);
    }
    
    private String generatePublicIdentifier() {
        return "SQ-QR-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12).toUpperCase();
    }

    public QRCodeResponse regenerateQRCode(String ownerId, String qrId) {
        QRCode oldQr = qrCodeRepository.findByQrId(qrId)
                .orElseThrow(() -> new RuntimeException("QR Code not found"));
                
        if (!oldQr.getCreatedBy().equals(ownerId)) {
            throw new RuntimeException("Unauthorized");
        }
        
        Business business = businessRepository.findById(oldQr.getBusinessId())
                .orElseThrow(() -> new RuntimeException("Business not found"));
                
        Queue queue = null;
        if (oldQr.getQueueId() != null) {
            queue = queueRepository.findById(oldQr.getQueueId()).orElse(null);
        }
        
        oldQr.setStatus(QRCodeStatus.REVOKED);
        oldQr.setDeactivatedAt(LocalDateTime.now());
        oldQr.setLastRegeneratedAt(LocalDateTime.now());
        qrCodeRepository.save(oldQr);
        
        return createQRCodeRecord(ownerId, business, queue, oldQr.getType(), oldQr.getVersion() + 1);
    }

    public QRCodeResponse changeQRCodeStatus(String ownerId, String qrId, QRCodeStatus newStatus) {
        QRCode qrCode = qrCodeRepository.findByQrId(qrId)
                .orElseThrow(() -> new RuntimeException("QR Code not found"));
                
        if (!qrCode.getCreatedBy().equals(ownerId)) {
            throw new RuntimeException("Unauthorized");
        }
        
        if (qrCode.getStatus() == QRCodeStatus.REVOKED) {
            throw new RuntimeException("Cannot change status of a revoked QR code");
        }
        
        qrCode.setStatus(newStatus);
        if (newStatus == QRCodeStatus.INACTIVE) {
            qrCode.setDeactivatedAt(LocalDateTime.now());
        }
        
        qrCode = qrCodeRepository.save(qrCode);
        
        Business business = businessRepository.findById(qrCode.getBusinessId()).orElse(null);
        Queue queue = qrCode.getQueueId() != null ? queueRepository.findById(qrCode.getQueueId()).orElse(null) : null;
        
        return mapToResponse(qrCode, business, queue);
    }

    public List<QRCodeResponse> getOwnerQRCodes(String ownerId) {
        Business business = businessRepository.findByOwnerId(ownerId)
                .stream().findFirst()
                .orElseThrow(() -> new RuntimeException("Business not found"));
                
        List<QRCode> qrCodes = qrCodeRepository.findByBusinessId(business.getId());
        
        return qrCodes.stream().map(qr -> {
            Queue queue = qr.getQueueId() != null ? queueRepository.findById(qr.getQueueId()).orElse(null) : null;
            return mapToResponse(qr, business, queue);
        }).collect(Collectors.toList());
    }

    public PublicQRCodeResponse validatePublicQRCode(String publicIdentifier) {
        QRCode qrCode = qrCodeRepository.findByPublicIdentifier(publicIdentifier)
                .orElseThrow(() -> new RuntimeException("QR Code not found"));
                
        Business business = businessRepository.findById(qrCode.getBusinessId())
                .orElseThrow(() -> new RuntimeException("Business not found"));
                
        Queue queue = null;
        if (qrCode.getQueueId() != null) {
            queue = queueRepository.findById(qrCode.getQueueId())
                    .orElseThrow(() -> new RuntimeException("Queue not found"));
        }
        
        return PublicQRCodeResponse.builder()
                .type(qrCode.getType())
                .publicIdentifier(qrCode.getPublicIdentifier())
                .businessId(business.getId())
                .businessName(business.getBusinessName())
                .businessCategory(business.getBusinessCategory())
                .businessStatus(business.getStatus() != null ? business.getStatus().name() : "OPEN")
                .queueId(queue != null ? queue.getId() : null)
                .queueName(queue != null ? queue.getName() : null)
                .queueStatus(queue != null ? queue.getStatus().name() : null)
                .currentWaitingCount(0) // Queue count logic to be implemented in Phase 6
                .estimatedWaitingTime(0)
                .qrStatus(qrCode.getStatus().name())
                .build();
    }

    private QRCodeResponse mapToResponse(QRCode qrCode, Business business, Queue queue) {
        return QRCodeResponse.builder()
                .qrId(qrCode.getQrId())
                .type(qrCode.getType())
                .publicIdentifier(qrCode.getPublicIdentifier())
                .businessId(qrCode.getBusinessId())
                .queueId(qrCode.getQueueId())
                .businessName(business != null ? business.getBusinessName() : null)
                .queueName(queue != null ? queue.getName() : null)
                .status(qrCode.getStatus())
                .version(qrCode.getVersion())
                .qrImageUrl(qrCode.getQrImageUrl())
                .createdAt(qrCode.getCreatedAt())
                .updatedAt(qrCode.getUpdatedAt())
                .build();
    }
}
