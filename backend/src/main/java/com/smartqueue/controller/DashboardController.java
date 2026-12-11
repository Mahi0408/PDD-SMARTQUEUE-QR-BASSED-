package com.smartqueue.controller;

import com.smartqueue.dto.DashboardDTOs.CustomerActiveTokenDTO;
import com.smartqueue.dto.DashboardDTOs.NearbyBusinessDTO;
import com.smartqueue.dto.DashboardDTOs.OwnerQueueDTO;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.DashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/dashboard")
@RequiredArgsConstructor
@SuppressWarnings("null")
public class DashboardController {

    private final DashboardService dashboardService;
    private final OwnershipService ownershipService;

    @GetMapping("/customer/{customerId}/tokens")
    @PreAuthorize("hasRole('CUSTOMER')")
    public ResponseEntity<List<CustomerActiveTokenDTO>> getCustomerTokens(Authentication authentication, @PathVariable String customerId) {
        ownershipService.verifyCustomerIdentity(customerId, authentication);
        return ResponseEntity.ok(dashboardService.getCustomerActiveTokens(customerId));
    }

    @GetMapping("/customer/nearby-businesses")
    public ResponseEntity<List<NearbyBusinessDTO>> getNearbyBusinesses() {
        return ResponseEntity.ok(dashboardService.getNearbyBusinesses());
    }

    @GetMapping("/owner/{ownerId}/queues")
    @PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
    public ResponseEntity<List<OwnerQueueDTO>> getOwnerQueues(Authentication authentication, @PathVariable String ownerId) {
        ownershipService.verifyOwnerIdentity(ownerId, authentication);
        return ResponseEntity.ok(dashboardService.getOwnerQueues(ownerId));
    }
}
