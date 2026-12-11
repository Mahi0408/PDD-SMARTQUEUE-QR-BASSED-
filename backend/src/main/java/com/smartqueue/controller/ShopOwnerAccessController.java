package com.smartqueue.controller;

import com.smartqueue.dto.AuthDTOs.MessageResponse;
import com.smartqueue.dto.ShopOwnerAccessDTOs.CustomerProfileDTO;
import com.smartqueue.dto.ShopOwnerAccessDTOs.MessageRequestDTO;
import com.smartqueue.service.ShopOwnerAccessService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/owner/access")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
public class ShopOwnerAccessController {

    private final ShopOwnerAccessService shopOwnerAccessService;

    @GetMapping("/customer/{tokenId}")
    public ResponseEntity<CustomerProfileDTO> getCustomerProfile(@PathVariable String tokenId) {
        return ResponseEntity.ok(shopOwnerAccessService.getCustomerProfileByToken(tokenId));
    }

    @PostMapping("/customer/{tokenId}/message")
    public ResponseEntity<MessageResponse> sendMessageToCustomer(
            @PathVariable String tokenId,
            @Valid @RequestBody MessageRequestDTO request) {
        
        shopOwnerAccessService.sendMessageToCustomer(tokenId, request);
        return ResponseEntity.ok(new MessageResponse("Message sent to customer successfully."));
    }
}
