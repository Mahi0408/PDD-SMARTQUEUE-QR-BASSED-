package com.smartqueue.controller;

import com.smartqueue.dto.QRCodeResponse;
import com.smartqueue.enums.QRCodeStatus;
import com.smartqueue.service.QRCodeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/owner/qr")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('BUSINESS_OWNER', 'OWNER')")
@SuppressWarnings("null")
public class QRCodeController {

    private final QRCodeService qrCodeService;

    @PostMapping("/shop")
    public ResponseEntity<QRCodeResponse> generateShopQRCode(Authentication authentication) {
        return ResponseEntity.ok(qrCodeService.generateShopQRCode(authentication.getName()));
    }

    @PostMapping("/queue/{queueId}")
    public ResponseEntity<QRCodeResponse> generateQueueQRCode(@PathVariable String queueId, Authentication authentication) {
        return ResponseEntity.ok(qrCodeService.generateQueueQRCode(authentication.getName(), queueId));
    }

    @GetMapping
    public ResponseEntity<List<QRCodeResponse>> getOwnerQRCodes(Authentication authentication) {
        return ResponseEntity.ok(qrCodeService.getOwnerQRCodes(authentication.getName()));
    }

    @PostMapping("/{qrId}/regenerate")
    public ResponseEntity<QRCodeResponse> regenerateQRCode(@PathVariable String qrId, Authentication authentication) {
        return ResponseEntity.ok(qrCodeService.regenerateQRCode(authentication.getName(), qrId));
    }

    @PatchMapping("/{qrId}/activate")
    public ResponseEntity<QRCodeResponse> activateQRCode(@PathVariable String qrId, Authentication authentication) {
        return ResponseEntity.ok(qrCodeService.changeQRCodeStatus(authentication.getName(), qrId, QRCodeStatus.ACTIVE));
    }

    @PatchMapping("/{qrId}/deactivate")
    public ResponseEntity<QRCodeResponse> deactivateQRCode(@PathVariable String qrId, Authentication authentication) {
        return ResponseEntity.ok(qrCodeService.changeQRCodeStatus(authentication.getName(), qrId, QRCodeStatus.INACTIVE));
    }
}
