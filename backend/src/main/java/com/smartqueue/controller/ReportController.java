package com.smartqueue.controller;

import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/owner/reports")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
@SuppressWarnings("null")
public class ReportController {

    private final ReportService reportService;
    private final OwnershipService ownershipService;

    @GetMapping("/{businessId}/daily")
    public ResponseEntity<Object> getDailyReport(Authentication authentication, @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        return ResponseEntity.ok(reportService.getDailyReport(businessId));
    }
}
