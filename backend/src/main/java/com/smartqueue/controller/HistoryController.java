package com.smartqueue.controller;

import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.HistoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

import java.util.List;

@RestController
@RequestMapping("/api/v1/owner/history")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
public class HistoryController {

    private final HistoryService historyService;
    private final OwnershipService ownershipService;

    @GetMapping("/{businessId}")
    public ResponseEntity<?> getHistory(Authentication authentication, @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        return ResponseEntity.ok(historyService.getHistoryForBusiness(businessId));
    }

    @PostMapping("/clear")
    public ResponseEntity<Void> clearHistory(Authentication authentication, @RequestBody List<String> historyIds) {
        ownershipService.requireAuthenticatedOwner(authentication);
        historyService.clearHistory(historyIds);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/clear-all/{businessId}")
    public ResponseEntity<Void> clearAllHistory(Authentication authentication, @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        historyService.clearAllHistoryForBusiness(businessId);
        return ResponseEntity.ok().build();
    }
}
