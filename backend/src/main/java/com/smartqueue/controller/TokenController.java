package com.smartqueue.controller;

import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.dto.WalkInDTO;
import com.smartqueue.service.TokenService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/owner")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
@SuppressWarnings("null")
public class TokenController {

    private final TokenService tokenService;

    @PostMapping("/queues/{queueId}/walkin")
    public ResponseEntity<TokenResponse> addWalkIn(
            Authentication authentication,
            @PathVariable String queueId,
            @Valid @RequestBody WalkInDTO request) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(tokenService.addWalkInToken(queueId, request, ownerId));
    }

    @PostMapping("/queues/{queueId}/call-next")
    public ResponseEntity<TokenResponse> callNext(
            Authentication authentication,
            @PathVariable String queueId) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(tokenService.callNext(queueId, ownerId));
    }

    @PostMapping("/tokens/{tokenId}/complete")
    public ResponseEntity<Void> completeToken(
            Authentication authentication,
            @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        tokenService.completeToken(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/tokens/{tokenId}/recall")
    public ResponseEntity<Void> recallToken(
            Authentication authentication,
            @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        tokenService.recall(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/tokens/{tokenId}/hold")
    public ResponseEntity<Void> holdToken(
            Authentication authentication,
            @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        tokenService.holdToken(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/tokens/{tokenId}/resume")
    public ResponseEntity<Void> resumeToken(
            Authentication authentication,
            @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        tokenService.resumeToken(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/tokens/{tokenId}/skip")
    public ResponseEntity<Void> skipToken(
            Authentication authentication,
            @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        tokenService.skipToken(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/tokens/{tokenId}/cancel")
    public ResponseEntity<Void> cancelToken(
            Authentication authentication,
            @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        tokenService.cancelToken(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/tokens/{tokenId}/recovery")
    public ResponseEntity<Void> moveToRecovery(
            Authentication authentication,
            @PathVariable String tokenId) {
        String ownerId = authentication.getName();
        tokenService.moveToRecovery(tokenId, ownerId);
        return ResponseEntity.ok().build();
    }
}
