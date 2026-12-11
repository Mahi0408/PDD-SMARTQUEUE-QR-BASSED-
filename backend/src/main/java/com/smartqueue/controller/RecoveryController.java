package com.smartqueue.controller;

import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.RecoveryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;

@RestController
@RequestMapping("/api/v1/owner/recovery")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
public class RecoveryController {

    private final RecoveryService recoveryService;
    private final OwnershipService ownershipService;

    @GetMapping("/{businessId}")
    public ResponseEntity<?> getRecoveryQueue(Authentication authentication, @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        String ownerId = authentication.getName();
        return ResponseEntity.ok(recoveryService.getRecoveryTokens(businessId, ownerId));
    }

    @PostMapping("/move/{tokenId}")
    public ResponseEntity<Void> moveToRecovery(Authentication authentication, @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        recoveryService.moveToRecovery(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/restore/{tokenId}")
    public ResponseEntity<Void> restore(Authentication authentication, @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        recoveryService.restoreFromRecovery(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/call/{tokenId}")
    public ResponseEntity<Void> callRecovery(Authentication authentication, @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        recoveryService.callRecovery(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{tokenId}")
    public ResponseEntity<Void> remove(Authentication authentication, @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        recoveryService.removeAndArchiveFromRecovery(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/move-to-bottom/{tokenId}")
    public ResponseEntity<Void> moveToBottom(Authentication authentication, @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        recoveryService.moveToBottom(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }
}
