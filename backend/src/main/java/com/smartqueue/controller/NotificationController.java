package com.smartqueue.controller;

import com.smartqueue.entity.Notification;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/owner/notifications")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
public class NotificationController {

    private final NotificationService notificationService;
    private final OwnershipService ownershipService;

    @GetMapping("/{ownerId}")
    public ResponseEntity<List<Notification>> getNotifications(Authentication authentication, @PathVariable String ownerId) {
        ownershipService.verifyOwnerIdentity(ownerId, authentication);
        return ResponseEntity.ok(notificationService.getNotifications(ownerId));
    }

    @PutMapping("/{notificationId}/read")
    public ResponseEntity<Void> markAsRead(Authentication authentication, @PathVariable String notificationId) {
        ownershipService.requireAuthenticatedOwner(authentication);
        notificationService.markAsRead(notificationId);
        return ResponseEntity.ok().build();
    }
}
