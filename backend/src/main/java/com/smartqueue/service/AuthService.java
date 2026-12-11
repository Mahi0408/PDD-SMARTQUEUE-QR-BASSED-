package com.smartqueue.service;

import com.smartqueue.dto.AuthDTOs.*;
import com.smartqueue.entity.OTPVerification;
import com.smartqueue.repository.OTPVerificationRepository;
import com.smartqueue.entity.Customer;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.Owner;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.security.JwtUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

import java.util.Random;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final CustomerRepository customerRepository;
    private final OwnerRepository ownerRepository;
    private final BusinessRepository businessRepository;
    private final OTPVerificationRepository otpRepository;
    
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final AuthenticationManager authenticationManager;
    private final UserDetailsService userDetailsService;

    public void sendOtp(SendOtpRequest request) {
        String otp = String.format("%06d", new Random().nextInt(999999));
        LocalDateTime now = LocalDateTime.now();

        OTPVerification otpVerification = otpRepository.findByEmail(request.getEmail())
                .orElse(OTPVerification.builder().email(request.getEmail()).build());

        if (otpVerification.getCreatedTime() != null && otpVerification.getCreatedTime().plusSeconds(60).isAfter(now)) {
            throw new RuntimeException("Please wait 60 seconds before requesting another OTP");
        }

        otpVerification.setOtp(otp);
        otpVerification.setCreatedTime(now);
        otpVerification.setExpiryTime(now.plusMinutes(5));
        otpVerification.setAttempts(0);
        otpVerification.setVerified(false);

        otpRepository.save(otpVerification);
        emailService.sendOtpEmail(request.getEmail(), otp, request.getRole());
    }

    public void verifyOtp(VerifyOtpRequest request) {
        OTPVerification otpVerification = otpRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("OTP not requested for this email"));

        if (otpVerification.getExpiryTime().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("OTP has expired");
        }

        if (otpVerification.getAttempts() >= 5) {
            throw new RuntimeException("Maximum OTP attempts reached.");
        }

        if (!otpVerification.getOtp().equals(request.getOtp())) {
            otpVerification.setAttempts(otpVerification.getAttempts() + 1);
            otpRepository.save(otpVerification);
            throw new RuntimeException("Invalid OTP");
        }

        otpVerification.setVerified(true);
        otpRepository.save(otpVerification);
    }

    @Transactional
    @SuppressWarnings("null")
    public void registerCustomer(CustomerRegisterRequest request) {
        verifyEmailIsVerified(request.getEmail());

        if (customerRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered as a customer");
        }

        if (request.getConfirmPassword() != null && !request.getPassword().equals(request.getConfirmPassword())) {
            throw new RuntimeException("Passwords do not match");
        }

        Customer customer = Customer.builder()
                .name(request.getName())
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .gender(request.getGender())
                .age(request.getAge())
                .phoneNumber(request.getPhoneNumber())
                .accessibilityNeeds(request.getAccessibilityNeeds())
                .agreedToTerms(request.getAgreedToTerms())
                .role("ROLE_CUSTOMER")
                .isVerified(true)
                .build();

        customerRepository.save(customer);
        otpRepository.findByEmail(request.getEmail()).ifPresent(otpRepository::delete);
    }

    @Transactional
    @SuppressWarnings("null")
    public void registerOwner(OwnerRegisterRequest request) {
        verifyEmailIsVerified(request.getEmail());
        
        if (ownerRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already registered as a business owner");
        }
        
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new RuntimeException("Passwords do not match");
        }

        Owner owner = Owner.builder()
                .ownerName(request.getOwnerName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phoneNumber(request.getPhoneNumber())
                .role("ROLE_BUSINESS_OWNER")
                .isVerified(true)
                .build();

        owner = ownerRepository.save(owner);

        Business business = Business.builder()
                .ownerId(owner.getId())
                .businessName(request.getBusinessName())
                .businessCategory(request.getBusinessCategory())
                .address(com.smartqueue.entity.BusinessAddress.builder().street(request.getBusinessAddress()).build())
                .description(request.getBusinessDescription())
                .timings(com.smartqueue.entity.BusinessTiming.builder()
                    .openingTime(request.getOpeningTime())
                    .closingTime(request.getClosingTime())
                    .build())
                .businessLogo(request.getBusinessLogo())
                .build();

        businessRepository.save(business);
        otpRepository.findByEmail(request.getEmail()).ifPresent(otpRepository::delete);
    }

    public AuthResponse loginCustomer(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken("CUSTOMER:" + request.getEmail(), request.getPassword())
        );

        Customer customer = customerRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
        
        customer.setLastLogin(LocalDateTime.now());
        customerRepository.save(customer);

        return buildAuthResponse("CUSTOMER:" + customer.getEmail(), customer.getEmail(), customer.getId(), customer.getRole());
    }

    public AuthResponse loginOwner(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken("OWNER:" + request.getEmail(), request.getPassword())
        );

        Owner owner = ownerRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Owner not found"));
        
        owner.setLastLogin(LocalDateTime.now());
        ownerRepository.save(owner);

        return buildAuthResponse("OWNER:" + owner.getEmail(), owner.getEmail(), owner.getId(), owner.getRole());
    }

    private AuthResponse buildAuthResponse(String username, String email, String id, String role) {
        UserDetails userDetails = userDetailsService.loadUserByUsername(username);
        return AuthResponse.builder()
                .accessToken(jwtUtil.generateToken(userDetails))
                .refreshToken(jwtUtil.generateRefreshToken(userDetails))
                .userId(id)
                .email(email)
                .role(role)
                .build();
    }
    
    private void verifyEmailIsVerified(String email) {
        OTPVerification otpVerification = otpRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Email not verified"));
        if (!otpVerification.isVerified()) {
            throw new RuntimeException("Email not verified");
        }
    }
}
