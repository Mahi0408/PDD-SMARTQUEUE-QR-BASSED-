package com.smartqueue.service;

import com.smartqueue.dto.ProfileDTO;
import com.smartqueue.entity.Owner;
import com.smartqueue.entity.Business;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.repository.BusinessRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ProfileService {
    private final OwnerRepository ownerRepository;
    private final BusinessRepository businessRepository;

    public ProfileDTO getProfile(String ownerId) {
        Owner owner = ownerRepository.findById(ownerId)
                .orElseThrow(() -> new RuntimeException("Owner not found"));
        
        Business business = businessRepository.findByOwnerId(ownerId).stream().findFirst()
                .orElse(Business.builder().businessName("").address(com.smartqueue.entity.BusinessAddress.builder().street("").build()).build());
                
        return ProfileDTO.builder()
                .ownerName(owner.getOwnerName())
                .email(owner.getEmail())
                .phone(owner.getPhoneNumber())
                .address(business.getAddress() != null ? business.getAddress().getStreet() : "")
                .businessId(business.getId())
                .businessName(business.getBusinessName())
                .startTime(business.getTimings() != null ? business.getTimings().getOpeningTime() : "")
                .closeTime(business.getTimings() != null ? business.getTimings().getClosingTime() : "")
                .description(business.getDescription())
                .profilePictureUrl(owner.getProfilePictureUrl())
                .shopImages(business.getShopImages())
                .build();
    }

    public void updateProfile(String ownerId, ProfileDTO profileDTO) {
        Owner owner = ownerRepository.findById(ownerId)
                .orElseThrow(() -> new RuntimeException("Owner not found"));
                
        owner.setOwnerName(profileDTO.getOwnerName());
        owner.setPhoneNumber(profileDTO.getPhone());
        owner.setEmail(profileDTO.getEmail());
        owner.setProfilePictureUrl(profileDTO.getProfilePictureUrl());
        ownerRepository.save(owner);
        
        businessRepository.findByOwnerId(ownerId).stream().findFirst().ifPresent(business -> {
            business.setBusinessName(profileDTO.getBusinessName());
            if (business.getAddress() == null) {
                business.setAddress(new com.smartqueue.entity.BusinessAddress());
            }
            business.getAddress().setStreet(profileDTO.getAddress());
            
            if (business.getTimings() == null) {
                business.setTimings(new com.smartqueue.entity.BusinessTiming());
            }
            business.getTimings().setOpeningTime(profileDTO.getStartTime());
            business.getTimings().setClosingTime(profileDTO.getCloseTime());
            business.setDescription(profileDTO.getDescription());
            business.setShopImages(profileDTO.getShopImages());
            businessRepository.save(business);
        });
    }
}
