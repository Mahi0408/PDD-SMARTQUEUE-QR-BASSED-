package com.smartqueue.controller;

import com.smartqueue.dto.BusinessRegistrationRequest;
import com.smartqueue.dto.BusinessResponse;
import com.smartqueue.dto.BusinessStatusRequest;
import com.smartqueue.dto.BusinessUpdateRequest;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.Owner;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.service.BusinessService;
import com.smartqueue.service.FileStorageService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Objects;

@RestController
@RequestMapping("/api/v1/owner/business")
@RequiredArgsConstructor
@CrossOrigin("*")
@SuppressWarnings("null")
public class BusinessController {

    private final BusinessService businessService;
    private final OwnerRepository ownerRepository;
    private final FileStorageService fileStorageService;
    private final BusinessRepository businessRepository;

    private String getOwnerId(UserDetails userDetails) {
        if (userDetails == null || userDetails.getUsername() == null) {
            throw new RuntimeException("Authenticated user not found.");
        }
        String username = userDetails.getUsername();
        if (username.startsWith("OWNER:")) {
            username = username.substring(6);
        }
        final String searchEmail = username;
        Owner owner = ownerRepository.findByEmail(searchEmail)
                .or(() -> ownerRepository.findById(Objects.requireNonNull(searchEmail)))
                .orElseThrow(() -> new RuntimeException("Authenticated user not found."));
        return owner.getId();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
    public ResponseEntity<BusinessResponse> registerBusiness(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody BusinessRegistrationRequest request) {
        String ownerId = getOwnerId(userDetails);
        BusinessResponse response = businessService.registerBusiness(ownerId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
    public ResponseEntity<BusinessResponse> getMyBusiness(
            @AuthenticationPrincipal UserDetails userDetails) {
        String ownerId = getOwnerId(userDetails);
        BusinessResponse response = businessService.getMyBusiness(ownerId);
        return ResponseEntity.ok(response);
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
    public ResponseEntity<BusinessResponse> updateBusiness(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody BusinessUpdateRequest request) {
        String ownerId = getOwnerId(userDetails);
        BusinessResponse response = businessService.updateBusiness(ownerId, request);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/status")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
    public ResponseEntity<BusinessResponse> updateBusinessStatus(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestBody BusinessStatusRequest request) {
        String ownerId = getOwnerId(userDetails);
        BusinessResponse response = businessService.updateBusinessStatus(ownerId, request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/upload-logo")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
    public ResponseEntity<BusinessResponse> uploadLogo(
            @AuthenticationPrincipal UserDetails userDetails,
            @RequestParam("file") MultipartFile file) {
        String ownerId = getOwnerId(userDetails);
        Business business = businessRepository
                .findByOwnerId(ownerId).orElseThrow(() -> new RuntimeException("Business not found"));

        try {
            String fileUrl = fileStorageService.storeFile(file, "logos");
            business.setBusinessLogo(fileUrl);
            businessRepository.save(business);

            return ResponseEntity.ok(businessService.getMyBusiness(ownerId));
        } catch (IOException ex) {
            throw new RuntimeException("Could not store file. Please try again!", ex);
        }
    }
}
