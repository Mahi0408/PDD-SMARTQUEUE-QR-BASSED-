package com.smartqueue.repository;

import com.smartqueue.entity.QRCode;
import com.smartqueue.enums.QRCodeStatus;
import com.smartqueue.enums.QRCodeType;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface QRCodeRepository extends MongoRepository<QRCode, String> {
    Optional<QRCode> findByPublicIdentifier(String publicIdentifier);
    Optional<QRCode> findByQrId(String qrId);
    
    List<QRCode> findByBusinessId(String businessId);
    List<QRCode> findByBusinessIdAndType(String businessId, QRCodeType type);
    
    Optional<QRCode> findByBusinessIdAndTypeAndStatus(String businessId, QRCodeType type, QRCodeStatus status);
    Optional<QRCode> findByQueueIdAndTypeAndStatus(String queueId, QRCodeType type, QRCodeStatus status);
    
    boolean existsByPublicIdentifier(String publicIdentifier);
}
