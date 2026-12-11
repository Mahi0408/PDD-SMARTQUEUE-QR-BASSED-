package com.smartqueue.controller;

import com.smartqueue.dto.DashboardDTO;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.OwnerDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/owner/dashboard")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
@SuppressWarnings("null")
public class OwnerDashboardController {

    private final OwnerDashboardService ownerDashboardService;
    private final OwnershipService ownershipService;

    @GetMapping("/{businessId}/stats")
    public ResponseEntity<DashboardDTO> getDashboardStats(Authentication authentication, @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        return ResponseEntity.ok(ownerDashboardService.getDashboardStats(businessId));
    }
}
