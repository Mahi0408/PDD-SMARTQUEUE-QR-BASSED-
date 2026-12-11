package com.smartqueue.controller;

import com.smartqueue.dto.AnalyticsDTOs.AnalyticsDashboardResponse;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/owner/analytics")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final OwnershipService ownershipService;

    @GetMapping("/{businessId}")
    public ResponseEntity<AnalyticsDashboardResponse> getAnalyticsDashboard(
            Authentication authentication,
            @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        String ownerId = authentication.getName();
        return ResponseEntity.ok(analyticsService.getAnalyticsDashboard(businessId, ownerId));
    }
}
