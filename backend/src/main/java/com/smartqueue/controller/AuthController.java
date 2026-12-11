package com.smartqueue.controller;

import com.smartqueue.dto.AuthDTOs.*;
import com.smartqueue.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/send-otp")
    public ResponseEntity<MessageResponse> sendOtp(@Valid @RequestBody SendOtpRequest request) {
        authService.sendOtp(request);
        return ResponseEntity.ok(new MessageResponse("OTP sent successfully to your email."));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<MessageResponse> verifyOtp(@Valid @RequestBody VerifyOtpRequest request) {
        authService.verifyOtp(request);
        return ResponseEntity.ok(new MessageResponse("OTP verified successfully."));
    }

    @PostMapping("/customer/register")
    public ResponseEntity<MessageResponse> registerCustomer(@Valid @RequestBody CustomerRegisterRequest request) {
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            return ResponseEntity.badRequest().body(new MessageResponse("Passwords do not match"));
        }
        authService.registerCustomer(request);
        return ResponseEntity.ok(new MessageResponse("Customer registered successfully."));
    }

    @PostMapping("/owner/register")
    public ResponseEntity<MessageResponse> registerOwner(@Valid @RequestBody OwnerRegisterRequest request) {
        authService.registerOwner(request);
        return ResponseEntity.ok(new MessageResponse("Business Owner registered successfully."));
    }

    @PostMapping("/customer/login")
    public ResponseEntity<AuthResponse> loginCustomer(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.loginCustomer(request));
    }

    @PostMapping("/owner/login")
    public ResponseEntity<AuthResponse> loginOwner(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.loginOwner(request));
    }
}
