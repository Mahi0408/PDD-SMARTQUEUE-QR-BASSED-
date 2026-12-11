package com.smartqueue.service;

import com.smartqueue.dto.ShopOwnerDTOs.ShopOwnerRegistrationRequest;
import com.smartqueue.entity.OTPVerification;
import com.smartqueue.entity.Owner;
import com.smartqueue.entity.Business;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.OTPVerificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ShopOwnerService {

    private final OwnerRepository ownerRepository;
    private final BusinessRepository businessRepository;
    private final OTPVerificationRepository otpRepository;
    private final PasswordEncoder passwordEncoder;
    private final GeocodingService geocodingService;

    @Transactional
    public void registerShopOwner(ShopOwnerRegistrationRequest request) {
        // 1. Verify OTP Status
        OTPVerification otpVerification = otpRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Email not verified or OTP not requested"));

        if (!otpVerification.isVerified()) {
            throw new RuntimeException("Email not verified. Please verify OTP first.");
        }

        // 2. Check if already registered
        if (ownerRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered as Shop Owner");
        }

        // 3. Get Geocoding (Latitude, Longitude)
        double[] coords = geocodingService.getCoordinates(request.getTextAddress());
        double latitude = coords[0];
        double longitude = coords[1];

        // 4. Create and Save Owner
        Owner owner = Owner.builder()
                .ownerName(request.getOwnerName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phoneNumber(request.getPublicPhoneNumber())
                .role("ROLE_BUSINESS_OWNER")
                .isVerified(true)
                .build();
        
        owner = ownerRepository.save(owner);

        // 5. Create and Save Business
        Business business = Business.builder()
                .ownerId(owner.getId())
                .businessName(request.getShopName())
                .businessCategory(request.getShopCategory() != null ? request.getShopCategory().name() : null)
                .address(com.smartqueue.entity.BusinessAddress.builder().street(request.getTextAddress()).build())
                .location(new com.smartqueue.entity.GeoLocation(latitude, longitude))
                .timings(com.smartqueue.entity.BusinessTiming.builder()
                    .openingTime("09:00 AM")
                    .closingTime("09:00 PM")
                    .build())
                .build();

        businessRepository.save(business);

        // 5. Cleanup OTP
        otpRepository.delete(otpVerification);
    }
}
