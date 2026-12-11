package com.smartqueue.service;

import com.smartqueue.dto.AuthDTOs.*;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.Customer;
import com.smartqueue.entity.OTPVerification;
import com.smartqueue.entity.Owner;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.OTPVerificationRepository;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class AuthServiceTest {

    @Mock private CustomerRepository customerRepository;
    @Mock private OwnerRepository ownerRepository;
    @Mock private BusinessRepository businessRepository;
    @Mock private OTPVerificationRepository otpRepository;
    @Mock private EmailService emailService;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtUtil jwtUtil;
    @Mock private AuthenticationManager authenticationManager;
    @Mock private UserDetailsService userDetailsService;

    @InjectMocks
    private AuthService authService;

    @Test
    void sendOtp_GeneratesSixDigitOtpAndSendsEmail() {
        SendOtpRequest req = new SendOtpRequest();
        req.setEmail("alice@test.com");
        req.setRole("CUSTOMER");

        when(otpRepository.findByEmail("alice@test.com")).thenReturn(Optional.empty());

        authService.sendOtp(req);

        ArgumentCaptor<OTPVerification> captor = ArgumentCaptor.forClass(OTPVerification.class);
        verify(otpRepository).save(captor.capture());
        OTPVerification saved = captor.getValue();
        assertTrue(saved.getOtp().matches("^\\d{6}$"));
        assertEquals(0, saved.getAttempts());
        assertFalse(saved.isVerified());
        assertTrue(saved.getExpiryTime().isAfter(saved.getCreatedTime().plusMinutes(4)));
        verify(emailService).sendOtpEmail("alice@test.com", saved.getOtp(), "CUSTOMER");
    }

    @Test
    void sendOtp_RejectsResendWithin60Seconds() {
        SendOtpRequest req = new SendOtpRequest();
        req.setEmail("alice@test.com");

        OTPVerification recent = OTPVerification.builder()
                .email("alice@test.com")
                .createdTime(LocalDateTime.now().minusSeconds(20))
                .build();
        when(otpRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(recent));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> authService.sendOtp(req));
        assertTrue(ex.getMessage().contains("60 seconds"));
        verify(emailService, never()).sendOtpEmail(anyString(), anyString(), any());
    }

    @Test
    void verifyOtp_SuccessMarksVerified() {
        VerifyOtpRequest req = new VerifyOtpRequest();
        req.setEmail("alice@test.com");
        req.setOtp("123456");

        OTPVerification otp = OTPVerification.builder()
                .email("alice@test.com").otp("123456")
                .expiryTime(LocalDateTime.now().plusMinutes(3))
                .attempts(0).verified(false).build();
        when(otpRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(otp));

        authService.verifyOtp(req);

        assertTrue(otp.isVerified());
        verify(otpRepository).save(otp);
    }

    @Test
    void verifyOtp_ExpiredThrows() {
        VerifyOtpRequest req = new VerifyOtpRequest();
        req.setEmail("alice@test.com");
        req.setOtp("123456");

        OTPVerification otp = OTPVerification.builder()
                .email("alice@test.com").otp("123456")
                .expiryTime(LocalDateTime.now().minusMinutes(1)).build();
        when(otpRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(otp));

        assertThrows(RuntimeException.class, () -> authService.verifyOtp(req));
    }

    @Test
    void verifyOtp_IncrementsAttemptsAndLocksAtFive() {
        VerifyOtpRequest req = new VerifyOtpRequest();
        req.setEmail("alice@test.com");
        req.setOtp("000000");

        OTPVerification otp = OTPVerification.builder()
                .email("alice@test.com").otp("123456")
                .expiryTime(LocalDateTime.now().plusMinutes(3))
                .attempts(4).build();
        when(otpRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(otp));

        RuntimeException first = assertThrows(RuntimeException.class, () -> authService.verifyOtp(req));
        assertEquals("Invalid OTP", first.getMessage());
        assertEquals(5, otp.getAttempts());

        req.setOtp("123456");
        RuntimeException second = assertThrows(RuntimeException.class, () -> authService.verifyOtp(req));
        assertTrue(second.getMessage().contains("Maximum OTP attempts"));
    }

    @Test
    void registerCustomer_SuccessHashesPasswordAndDeletesOtp() {
        OTPVerification verified = OTPVerification.builder().email("c@test.com").verified(true).build();
        when(otpRepository.findByEmail("c@test.com")).thenReturn(Optional.of(verified));
        when(customerRepository.existsByEmail("c@test.com")).thenReturn(false);
        when(passwordEncoder.encode("Pass@123")).thenReturn("$2a$hashed");

        CustomerRegisterRequest req = new CustomerRegisterRequest();
        req.setName("Alice");
        req.setUsername("alice");
        req.setEmail("c@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Pass@123");
        req.setAge(25);
        req.setPhoneNumber("+15551234567");
        req.setAgreedToTerms(true);

        authService.registerCustomer(req);

        ArgumentCaptor<Customer> captor = ArgumentCaptor.forClass(Customer.class);
        verify(customerRepository).save(captor.capture());
        assertEquals("$2a$hashed", captor.getValue().getPassword());
        assertEquals("ROLE_CUSTOMER", captor.getValue().getRole());
        verify(otpRepository).delete(verified);
    }

    @Test
    void registerCustomer_PasswordMismatchThrows() {
        OTPVerification verified = OTPVerification.builder().email("c@test.com").verified(true).build();
        when(otpRepository.findByEmail("c@test.com")).thenReturn(Optional.of(verified));
        when(customerRepository.existsByEmail("c@test.com")).thenReturn(false);

        CustomerRegisterRequest req = new CustomerRegisterRequest();
        req.setEmail("c@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Other@123");

        RuntimeException ex = assertThrows(RuntimeException.class, () -> authService.registerCustomer(req));
        assertEquals("Passwords do not match", ex.getMessage());
        verify(customerRepository, never()).save(any());
    }

    @Test
    void registerCustomer_UnverifiedEmailThrows() {
        when(otpRepository.findByEmail("c@test.com")).thenReturn(Optional.empty());
        CustomerRegisterRequest req = new CustomerRegisterRequest();
        req.setEmail("c@test.com");
        assertThrows(RuntimeException.class, () -> authService.registerCustomer(req));
    }

    @Test
    void registerOwner_SuccessCreatesOwnerAndBusiness() {
        OTPVerification verified = OTPVerification.builder().email("o@test.com").verified(true).build();
        when(otpRepository.findByEmail("o@test.com")).thenReturn(Optional.of(verified));
        when(ownerRepository.existsByEmail("o@test.com")).thenReturn(false);
        when(passwordEncoder.encode("Pass@123")).thenReturn("$2a$hash");
        when(ownerRepository.save(any(Owner.class))).thenAnswer(i -> {
            Owner o = i.getArgument(0);
            o.setId("owner-1");
            return o;
        });

        OwnerRegisterRequest req = new OwnerRegisterRequest();
        req.setOwnerName("Bob");
        req.setEmail("o@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Pass@123");
        req.setBusinessName("Bob Clinic");
        req.setBusinessCategory("CLINIC");
        req.setBusinessAddress("123 Main St");

        authService.registerOwner(req);

        verify(ownerRepository).save(any(Owner.class));
        verify(businessRepository).save(any(Business.class));
        verify(otpRepository).delete(verified);
    }

    @Test
    void registerOwner_PasswordMismatchThrows() {
        OTPVerification verified = OTPVerification.builder().email("o@test.com").verified(true).build();
        when(otpRepository.findByEmail("o@test.com")).thenReturn(Optional.of(verified));
        when(ownerRepository.existsByEmail("o@test.com")).thenReturn(false);

        OwnerRegisterRequest req = new OwnerRegisterRequest();
        req.setEmail("o@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Mismatch");

        assertThrows(RuntimeException.class, () -> authService.registerOwner(req));
        verify(ownerRepository, never()).save(any());
        verify(businessRepository, never()).save(any());
    }

    @Test
    void loginCustomer_ReturnsJwtTokensAndUpdatesLastLogin() {
        LoginRequest req = new LoginRequest();
        req.setEmail("c@test.com");
        req.setPassword("Pass@123");

        Customer customer = Customer.builder().id("cust-1").email("c@test.com").role("ROLE_CUSTOMER").build();
        UserDetails ud = new User("c@test.com", "encoded", List.of());

        when(customerRepository.findByEmail("c@test.com")).thenReturn(Optional.of(customer));
        when(userDetailsService.loadUserByUsername("CUSTOMER:c@test.com")).thenReturn(ud);
        when(jwtUtil.generateToken(ud)).thenReturn("access-jwt");
        when(jwtUtil.generateRefreshToken(ud)).thenReturn("refresh-jwt");

        AuthResponse res = authService.loginCustomer(req);

        assertEquals("access-jwt", res.getAccessToken());
        assertEquals("refresh-jwt", res.getRefreshToken());
        assertEquals("cust-1", res.getUserId());
        assertNotNull(customer.getLastLogin());
        verify(customerRepository).save(customer);
    }

    @Test
    void loginOwner_ReturnsJwtTokensAndUpdatesLastLogin() {
        LoginRequest req = new LoginRequest();
        req.setEmail("o@test.com");
        req.setPassword("Pass@123");

        Owner owner = Owner.builder().id("owner-1").email("o@test.com").role("ROLE_BUSINESS_OWNER").build();
        UserDetails ud = new User("o@test.com", "encoded", List.of());

        when(ownerRepository.findByEmail("o@test.com")).thenReturn(Optional.of(owner));
        when(userDetailsService.loadUserByUsername("OWNER:o@test.com")).thenReturn(ud);
        when(jwtUtil.generateToken(ud)).thenReturn("owner-access");
        when(jwtUtil.generateRefreshToken(ud)).thenReturn("owner-refresh");

        AuthResponse res = authService.loginOwner(req);

        assertEquals("owner-access", res.getAccessToken());
        assertEquals("owner-1", res.getUserId());
        assertNotNull(owner.getLastLogin());
        verify(ownerRepository).save(owner);
    }
}
