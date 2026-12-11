package com.smartqueue.controller;

import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.entity.QueueHistory;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.QueueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/owner/queues")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
@SuppressWarnings("null")
public class QueueController {

    private final QueueService queueService;
    private final OwnershipService ownershipService;

    @PostMapping
    public ResponseEntity<QueueResponse> createQueue(
            Authentication authentication,
            @Valid @RequestBody QueueCreateRequest request) {
        ownershipService.verifyBusinessOwnership(request.getBusinessId(), authentication);
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.createQueue(ownerId, request));
    }

    @GetMapping("/business/{businessId}")
    public ResponseEntity<List<QueueResponse>> getOwnerQueues(
            Authentication authentication,
            @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.getOwnerQueues(ownerId, businessId));
    }

    @PutMapping("/{queueId}")
    public ResponseEntity<QueueResponse> updateQueue(
            Authentication authentication,
            @PathVariable String queueId,
            @Valid @RequestBody QueueUpdateRequest request) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.updateQueue(queueId, ownerId, request));
    }

    @PatchMapping("/{queueId}/activate")
    public ResponseEntity<QueueResponse> activateQueue(
            Authentication authentication,
            @PathVariable String queueId) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.activateQueue(queueId, ownerId));
    }

    @PatchMapping("/{queueId}/pause")
    public ResponseEntity<QueueResponse> pauseQueue(
            Authentication authentication,
            @PathVariable String queueId) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.pauseQueue(queueId, ownerId));
    }

    @PatchMapping("/{queueId}/resume")
    public ResponseEntity<QueueResponse> resumeQueue(
            Authentication authentication,
            @PathVariable String queueId) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.resumeQueue(queueId, ownerId));
    }

    @PatchMapping("/{queueId}/close")
    public ResponseEntity<QueueResponse> closeQueue(
            Authentication authentication,
            @PathVariable String queueId) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.closeQueue(queueId, ownerId));
    }

    @GetMapping("/{queueId}/active")
    public ResponseEntity<ActiveQueueResponse> getActiveQueueDetails(
            Authentication authentication,
            @PathVariable String queueId) {
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.getActiveQueueDetails(queueId, ownerId));
    }

    @DeleteMapping("/{queueId}")
    public ResponseEntity<Void> deleteQueue(
            Authentication authentication,
            @PathVariable String queueId) {
        String ownerId = authentication.getName();
        queueService.deleteQueue(queueId, ownerId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/history/{businessId}")
    public ResponseEntity<List<QueueHistory>> getQueueHistory(
            Authentication authentication,
            @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        String ownerId = authentication.getName();
        return ResponseEntity.ok(queueService.getQueueHistory(businessId, ownerId));
    }

    @DeleteMapping("/history/{businessId}")
    public ResponseEntity<Void> clearHistory(
            Authentication authentication,
            @PathVariable String businessId) {
        ownershipService.verifyBusinessOwnership(businessId, authentication);
        String ownerId = authentication.getName();
        queueService.clearHistory(businessId, ownerId);
        return ResponseEntity.noContent().build();
    }
}
