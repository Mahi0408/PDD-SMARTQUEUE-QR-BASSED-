package com.smartqueue.controller;

import com.smartqueue.entity.Owner;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.repository.ShopOwnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@SuppressWarnings("null")
public class TestDbController {

    private final OwnerRepository ownerRepository;
    private final ShopOwnerRepository shopOwnerRepository;
    private final com.smartqueue.repository.BusinessRepository businessRepository;

    @GetMapping("/api/test-db")
    public Map<String, Object> testDb() {
        Map<String, Object> response = new HashMap<>();
        List<Owner> owners = ownerRepository.findAll();
        response.put("owners", owners);
        
        List<com.smartqueue.entity.ShopOwner> shopOwners = shopOwnerRepository.findAll();
        response.put("shopOwners", shopOwners);
        
        List<com.smartqueue.entity.Business> businesses = businessRepository.findAll();
        response.put("businesses", businesses);
        
        return response;
    }

    @GetMapping("/api/migrate-db")
    public String migrateDb() {
        List<com.smartqueue.entity.ShopOwner> shopOwners = shopOwnerRepository.findAll();
        for (com.smartqueue.entity.ShopOwner so : shopOwners) {
            if (!ownerRepository.existsByEmail(so.getEmail())) {
                Owner owner = Owner.builder()
                        .ownerName(so.getOwnerName())
                        .email(so.getEmail())
                        .password(so.getPassword())
                        .phoneNumber(so.getPublicPhoneNumber())
                        .role("ROLE_BUSINESS_OWNER")
                        .isVerified(true)
                        .build();
                owner = ownerRepository.save(owner);
                
                com.smartqueue.entity.Business business = com.smartqueue.entity.Business.builder()
                        .ownerId(owner.getId())
                        .businessName(so.getShopName())
                        .businessCategory(so.getShopCategory() != null ? so.getShopCategory().name() : "OTHER")
                        .address(com.smartqueue.entity.BusinessAddress.builder().street(so.getTextAddress()).build())
                        .location(new com.smartqueue.entity.GeoLocation(so.getLatitude(), so.getLongitude()))
                        .timings(com.smartqueue.entity.BusinessTiming.builder()
                            .openingTime("09:00 AM")
                            .closingTime("09:00 PM")
                            .build())
                        .build();
                businessRepository.save(business);
            }
        }
        return "Migration complete! " + shopOwners.size() + " accounts migrated.";
    }
}
