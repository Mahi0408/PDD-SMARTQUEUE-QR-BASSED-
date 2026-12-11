package com.smartqueue.controller;

import com.smartqueue.dto.AuthDTOs.SendOtpRequest;
import com.smartqueue.dto.AuthDTOs.VerifyOtpRequest;
import com.smartqueue.dto.ShopOwnerDTOs.ShopOwnerRegistrationRequest;
import com.smartqueue.service.AuthService;
import com.smartqueue.service.ShopOwnerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/shop-owners")
@RequiredArgsConstructor
public class ShopOwnerController {

    private final AuthService authService;
    private final ShopOwnerService shopOwnerService;

    @PostMapping("/send-otp")
    public ResponseEntity<String> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        authService.sendOtp(request);
        return ResponseEntity.ok("OTP sent successfully to " + request.getEmail());
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<String> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        authService.verifyOtp(request);
        return ResponseEntity.ok("OTP verified successfully");
    }

    @PostMapping("/register")
    public ResponseEntity<String> registerShopOwner(@Valid @RequestBody ShopOwnerRegistrationRequest request) {
        shopOwnerService.registerShopOwner(request);
        return ResponseEntity.ok("Shop Owner registered successfully.");
    }
}
