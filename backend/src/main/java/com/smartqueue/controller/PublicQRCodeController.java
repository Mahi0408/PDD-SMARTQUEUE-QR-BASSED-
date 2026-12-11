package com.smartqueue.controller;

import com.smartqueue.dto.PublicQRCodeResponse;
import com.smartqueue.service.QRCodeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/public/qr")
@RequiredArgsConstructor
public class PublicQRCodeController {

    private final QRCodeService qrCodeService;

    @GetMapping("/{publicIdentifier}")
    public ResponseEntity<PublicQRCodeResponse> validatePublicQRCode(@PathVariable String publicIdentifier) {
        return ResponseEntity.ok(qrCodeService.validatePublicQRCode(publicIdentifier));
    }
}
