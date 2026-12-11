package com.smartqueue.service;

import com.smartqueue.dto.BusinessRegistrationRequest;
import com.smartqueue.dto.BusinessResponse;
import com.smartqueue.dto.BusinessStatusRequest;
import com.smartqueue.dto.BusinessUpdateRequest;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.BusinessStatus;
import com.smartqueue.entity.GeoLocation;
import com.smartqueue.repository.BusinessRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class BusinessService {

    private final BusinessRepository businessRepository;
    private final GeocodingService geocodingService;
    private final WebSocketBroadcastService webSocketBroadcastService;

    public BusinessResponse registerBusiness(String ownerId, BusinessRegistrationRequest request) {
        if (businessRepository.existsByOwnerId(ownerId)) {
            throw new RuntimeException("You already have a registered business.");
        }

        GeoLocation location = new GeoLocation();
        if (request.getAddress() != null) {
            try {
                String addressStr = String.join(", ", 
                        request.getAddress().getDoorNumber(),
                        request.getAddress().getStreet(),
                        request.getAddress().getArea(),
                        request.getAddress().getCity(),
                        request.getAddress().getState(),
                        request.getAddress().getCountry());
                double[] coords = geocodingService.getCoordinates(addressStr);
                location.setLatitude(coords[0]);
                location.setLongitude(coords[1]);
            } catch (Exception e) {
                // Ignore geocoding failure for now
            }
        }

        String businessId = "SQ-BUS-" + String.format("%06d", (int)(Math.random() * 1000000));
        String qrIdentifier = "QR-" + UUID.randomUUID().toString();

        Business business = Business.builder()
                .ownerId(ownerId)
                .businessId(businessId)
                .businessName(request.getBusinessName())
                .businessCategory(request.getBusinessCategory())
                .description(request.getDescription())
                .gstNumber(request.getGstNumber())
                .registrationNumber(request.getRegistrationNumber())
                .businessEmail(request.getBusinessEmail())
                .businessPhone(request.getBusinessPhone())
                .alternativePhone(request.getAlternativePhone())
                .website(request.getWebsite())
                .address(request.getAddress())
                .location(location)
                .timings(request.getTimings())
                .socialLinks(request.getSocialLinks())
                .maximumQueueCapacity(request.getMaximumQueueCapacity())
                .defaultServiceTime(request.getDefaultServiceTime())
                .status(BusinessStatus.ACTIVE)
                .qrIdentifier(qrIdentifier)
                .build();

        Business savedBusiness = businessRepository.save(business);
        return mapToResponse(savedBusiness);
    }

    public BusinessResponse getMyBusiness(String ownerId) {
        Business business = businessRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new RuntimeException("Business not found for the given owner."));
        return mapToResponse(business);
    }

    public BusinessResponse updateBusiness(String ownerId, BusinessUpdateRequest request) {
        Business business = businessRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new RuntimeException("Business not found for the given owner."));

        if (request.getBusinessName() != null) business.setBusinessName(request.getBusinessName());
        if (request.getBusinessCategory() != null) business.setBusinessCategory(request.getBusinessCategory());
        if (request.getDescription() != null) business.setDescription(request.getDescription());
        
        if (request.getGstNumber() != null) business.setGstNumber(request.getGstNumber());
        if (request.getRegistrationNumber() != null) business.setRegistrationNumber(request.getRegistrationNumber());
        if (request.getBusinessEmail() != null) business.setBusinessEmail(request.getBusinessEmail());
        if (request.getBusinessPhone() != null) business.setBusinessPhone(request.getBusinessPhone());
        if (request.getAlternativePhone() != null) business.setAlternativePhone(request.getAlternativePhone());
        if (request.getWebsite() != null) business.setWebsite(request.getWebsite());
        
        if (request.getAddress() != null) {
            business.setAddress(request.getAddress());
            try {
                String addressStr = String.join(", ", 
                        request.getAddress().getDoorNumber(),
                        request.getAddress().getStreet(),
                        request.getAddress().getArea(),
                        request.getAddress().getCity(),
                        request.getAddress().getState(),
                        request.getAddress().getCountry());
                double[] coords = geocodingService.getCoordinates(addressStr);
                GeoLocation location = new GeoLocation(coords[0], coords[1]);
                business.setLocation(location);
            } catch (Exception e) {
                // Ignore geocoding failure for now
            }
        }
        
        if (request.getTimings() != null) business.setTimings(request.getTimings());
        if (request.getSocialLinks() != null) business.setSocialLinks(request.getSocialLinks());
        
        if (request.getMaximumQueueCapacity() != null) business.setMaximumQueueCapacity(request.getMaximumQueueCapacity());
        if (request.getDefaultServiceTime() != null) business.setDefaultServiceTime(request.getDefaultServiceTime());
        
        Business updatedBusiness = businessRepository.save(business);
        return mapToResponse(updatedBusiness);
    }

    public BusinessResponse updateBusinessStatus(String ownerId, BusinessStatusRequest request) {
        Business business = businessRepository.findByOwnerId(ownerId)
                .orElseThrow(() -> new RuntimeException("Business not found for the given owner."));
        
        business.setStatus(request.getStatus());
        Business updatedBusiness = businessRepository.save(business);
        
        // Broadcast the status update to WebSocket clients
        webSocketBroadcastService.broadcastShopStatusUpdate();
        
        return mapToResponse(updatedBusiness);
    }

    private BusinessResponse mapToResponse(Business business) {
        return BusinessResponse.builder()
                .id(business.getId())
                .businessId(business.getBusinessId())
                .ownerId(business.getOwnerId())
                .businessName(business.getBusinessName())
                .businessCategory(business.getBusinessCategory())
                .description(business.getDescription())
                .gstNumber(business.getGstNumber())
                .registrationNumber(business.getRegistrationNumber())
                .businessEmail(business.getBusinessEmail())
                .businessPhone(business.getBusinessPhone())
                .alternativePhone(business.getAlternativePhone())
                .website(business.getWebsite())
                .address(business.getAddress())
                .location(business.getLocation())
                .timings(business.getTimings())
                .socialLinks(business.getSocialLinks())
                .businessLogo(business.getBusinessLogo())
                .businessBanner(business.getBusinessBanner())
                .shopImages(business.getShopImages())
                .maximumQueueCapacity(business.getMaximumQueueCapacity())
                .defaultServiceTime(business.getDefaultServiceTime())
                .status(business.getStatus())
                .qrIdentifier(business.getQrIdentifier())
                .createdAt(business.getCreatedAt())
                .updatedAt(business.getUpdatedAt())
                .build();
    }
}
