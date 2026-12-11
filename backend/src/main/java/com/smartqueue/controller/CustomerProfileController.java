package com.smartqueue.controller;

import com.smartqueue.dto.CustomerProfileDTO;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.CustomerProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/customer/profile")
@RequiredArgsConstructor
@CrossOrigin("*")
@SuppressWarnings("null")
public class CustomerProfileController {

    private final CustomerProfileService customerProfileService;
    private final OwnershipService ownershipService;

    private String resolveTargetCustomerId(String customerId, Authentication authentication) {
        String targetId = (customerId != null && !customerId.isBlank() && !customerId.equals("me"))
                ? customerId
                : (authentication != null ? authentication.getName() : null);
        if (targetId != null && targetId.startsWith("CUSTOMER:")) {
            targetId = targetId.substring(9);
        }
        if (targetId == null || targetId.isBlank()) {
            throw new RuntimeException("Customer identifier missing");
        }
        return targetId;
    }

    @GetMapping({"/{customerId}", "/me"})
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<CustomerProfileDTO> getProfile(
            @PathVariable(required = false) String customerId,
            Authentication authentication
    ) {
        ownershipService.verifyCustomerIdentity(customerId, authentication);
        String targetId = resolveTargetCustomerId(customerId, authentication);
        return ResponseEntity.ok(customerProfileService.getCustomerProfile(targetId));
    }

    @PutMapping({"/{customerId}", "/me"})
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<Void> updateProfile(
            @PathVariable(required = false) String customerId,
            @Valid @RequestBody CustomerProfileDTO dto,
            Authentication authentication
    ) {
        ownershipService.verifyCustomerIdentity(customerId, authentication);
        String targetId = resolveTargetCustomerId(customerId, authentication);
        customerProfileService.updateCustomerProfile(targetId, dto);
        return ResponseEntity.ok().build();
    }
}
