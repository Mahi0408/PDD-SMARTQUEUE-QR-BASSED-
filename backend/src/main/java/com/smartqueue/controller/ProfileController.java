package com.smartqueue.controller;

import com.smartqueue.dto.ProfileDTO;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/owner/profile")
@RequiredArgsConstructor
@CrossOrigin("*")
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
@SuppressWarnings("null")
public class ProfileController {

    private final ProfileService profileService;
    private final OwnershipService ownershipService;

    @GetMapping("/{ownerId}")
    public ResponseEntity<ProfileDTO> getProfile(Authentication authentication, @PathVariable String ownerId) {
        ownershipService.verifyOwnerIdentity(ownerId, authentication);
        return ResponseEntity.ok(profileService.getProfile(ownerId));
    }

    @PutMapping("/{ownerId}")
    public ResponseEntity<Void> updateProfile(Authentication authentication, @PathVariable String ownerId, @RequestBody ProfileDTO profileDTO) {
        ownershipService.verifyOwnerIdentity(ownerId, authentication);
        profileService.updateProfile(ownerId, profileDTO);
        return ResponseEntity.ok().build();
    }
}
