package com.smartqueue.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartqueue.config.SecurityConfig;
import com.smartqueue.dto.AuthDTOs.*;
import com.smartqueue.dto.BusinessRegistrationRequest;
import com.smartqueue.dto.QueueDTOs.QueueCreateRequest;
import com.smartqueue.dto.QueueDTOs.QueueUpdateRequest;
import com.smartqueue.dto.ShopOwnerAccessDTOs.MessageRequestDTO;
import com.smartqueue.dto.WalkInDTO;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.repository.ShopOwnerRepository;
import com.smartqueue.security.JwtAuthFilter;
import com.smartqueue.security.JwtUtil;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.*;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {
        AuthController.class,
        QueueController.class,
        TokenController.class,
        BusinessController.class,
        ReportController.class,
        OwnerDashboardController.class,
        RecoveryController.class,
        AnalyticsController.class,
        ShopOwnerAccessController.class,
        CustomerProfileController.class,
        TestDbController.class
})
@Import({SecurityConfig.class, JwtAuthFilter.class, GlobalExceptionHandler.class})
@SuppressWarnings("null")
class ControllerValidationAndSecurityMvcTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockBean private JwtUtil jwtUtil;
    @MockBean private UserDetailsService userDetailsService;
    @MockBean private OwnershipService ownershipService;

    @MockBean private AuthService authService;
    @MockBean private QueueService queueService;
    @MockBean private TokenService tokenService;
    @MockBean private BusinessService businessService;
    @MockBean private FileStorageService fileStorageService;
    @MockBean private BusinessRepository businessRepository;
    @MockBean private OwnerRepository ownerRepository;
    @MockBean private ShopOwnerRepository shopOwnerRepository;
    @MockBean private ReportService reportService;
    @MockBean private OwnerDashboardService ownerDashboardService;
    @MockBean private RecoveryService recoveryService;
    @MockBean private AnalyticsService analyticsService;
    @MockBean private ShopOwnerAccessService shopOwnerAccessService;
    @MockBean private CustomerProfileService customerProfileService;

    @BeforeEach
    void setUpTokens() {
        UserDetails ownerUser = new User("owner@test.com", "pw", List.of(
                new SimpleGrantedAuthority("ROLE_BUSINESS_OWNER"),
                new SimpleGrantedAuthority("ROLE_OWNER")
        ));
        UserDetails customerUser = new User("alice@test.com", "pw", List.of(
                new SimpleGrantedAuthority("ROLE_CUSTOMER")
        ));

        when(jwtUtil.extractUsername("owner-jwt")).thenReturn("OWNER:owner@test.com");
        when(userDetailsService.loadUserByUsername("OWNER:owner@test.com")).thenReturn(ownerUser);
        when(jwtUtil.isTokenValid("owner-jwt", ownerUser)).thenReturn(true);

        when(jwtUtil.extractUsername("customer-jwt")).thenReturn("CUSTOMER:alice@test.com");
        when(userDetailsService.loadUserByUsername("CUSTOMER:alice@test.com")).thenReturn(customerUser);
        when(jwtUtil.isTokenValid("customer-jwt", customerUser)).thenReturn(true);

        when(jwtUtil.extractUsername("expired-jwt")).thenThrow(new ExpiredJwtException(null, null, "Expired"));
        when(jwtUtil.extractUsername("invalid-jwt")).thenThrow(new JwtException("Invalid"));
    }

    @Test
    void login_InvalidEmailAndBlankPasswordReturns400() throws Exception {
        LoginRequest req = new LoginRequest();
        req.setEmail("not-an-email");
        req.setPassword("");

        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void customerRegister_MissingAgeAndTermsFalseReturns400() throws Exception {
        CustomerRegisterRequest req = new CustomerRegisterRequest();
        req.setName("Alice");
        req.setUsername("alice");
        req.setEmail("alice@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Pass@123");
        req.setPhoneNumber("+15551234567");
        req.setAgreedToTerms(false);

        mockMvc.perform(post("/api/v1/auth/customer/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void customerRegister_NegativeAgeAndBadPhoneReturns400() throws Exception {
        CustomerRegisterRequest req = new CustomerRegisterRequest();
        req.setName("Alice");
        req.setUsername("alice");
        req.setEmail("alice@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Pass@123");
        req.setAge(-5);
        req.setPhoneNumber("abc");
        req.setAgreedToTerms(true);

        mockMvc.perform(post("/api/v1/auth/customer/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void customerRegister_PasswordMismatchReturns400() throws Exception {
        CustomerRegisterRequest req = new CustomerRegisterRequest();
        req.setName("Alice");
        req.setUsername("alice");
        req.setEmail("alice@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Other@123");
        req.setAge(25);
        req.setPhoneNumber("+15551234567");
        req.setAgreedToTerms(true);

        mockMvc.perform(post("/api/v1/auth/customer/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Passwords do not match"));
    }

    @Test
    void verifyOtp_NonSixDigitOtpReturns400() throws Exception {
        VerifyOtpRequest req = new VerifyOtpRequest();
        req.setEmail("alice@test.com");
        req.setOtp("123");

        mockMvc.perform(post("/api/v1/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void ownerRegister_BlankBusinessFieldsReturns400() throws Exception {
        OwnerRegisterRequest req = new OwnerRegisterRequest();
        req.setOwnerName("Bob");
        req.setEmail("bob@test.com");
        req.setPassword("Pass@123");
        req.setConfirmPassword("Pass@123");

        mockMvc.perform(post("/api/v1/auth/owner/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void createQueue_NegativeCapacityAndBlankNameReturns400() throws Exception {
        QueueCreateRequest req = QueueCreateRequest.builder()
                .businessId("biz-1").name("").maximumCapacity(-10).averageServiceTime(0).build();

        mockMvc.perform(post("/api/v1/owner/queues")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateQueue_NullCapacityReturns400() throws Exception {
        QueueUpdateRequest req = QueueUpdateRequest.builder().name("Main").build();

        mockMvc.perform(put("/api/v1/owner/queues/q1")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void addWalkIn_BlankNameAndInvalidPriorityReturns400() throws Exception {
        WalkInDTO req = WalkInDTO.builder().customerName("").priority("INVALID").build();

        mockMvc.perform(post("/api/v1/owner/queues/q1/walkin")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void registerBusiness_BlankNameAndBadEmailReturns400() throws Exception {
        BusinessRegistrationRequest req = new BusinessRegistrationRequest();
        req.setBusinessName("");
        req.setBusinessEmail("not-email");
        req.setMaximumQueueCapacity(-1);

        mockMvc.perform(post("/api/v1/owner/business")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void sendMessage_BlankMessageReturns400() throws Exception {
        MessageRequestDTO req = new MessageRequestDTO();
        req.setMessage("");

        mockMvc.perform(post("/api/v1/owner/access/customer/tok-1/message")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void jwtFilter_ExpiredAndMalformedTokensReturn401() throws Exception {
        mockMvc.perform(get("/api/v1/owner/reports/biz-1/daily")
                        .header("Authorization", "Bearer expired-jwt"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/owner/reports/biz-1/daily")
                        .header("Authorization", "Bearer invalid-jwt"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void testDbEndpoints_RequireAdminAuth() throws Exception {
        mockMvc.perform(get("/api/test-db")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/migrate-db")).andExpect(status().isForbidden());
    }

    @Test
    void customerRole_BlockedFromAllOwnerEndpointsWith403() throws Exception {
        mockMvc.perform(get("/api/v1/owner/reports/biz-1/daily").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/owner/dashboard/biz-1/stats").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/owner/analytics/biz-1").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/owner/recovery/biz-1").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/owner/queues/business/biz-1").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/owner/tokens/tok-1/complete").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/owner/access/customer/tok-1").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/test-db").header("Authorization", "Bearer customer-jwt")).andExpect(status().isForbidden());
    }

    @Test
    void ownerRole_AllowedOnOwnerReportWhenOwnedAndBlockedOnOtherBusinessIdor() throws Exception {
        when(reportService.getDailyReport("biz-owned")).thenReturn(Map.of("totalServed", 5));
        mockMvc.perform(get("/api/v1/owner/reports/biz-owned/daily")
                        .header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalServed").value(5));

        doThrow(new AccessDeniedException("Access denied")).when(ownershipService).verifyBusinessOwnership(eq("biz-other"), any());
        mockMvc.perform(get("/api/v1/owner/reports/biz-other/daily")
                        .header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isForbidden());
    }

    @Test
    void customerProfile_BlocksCrossCustomerIdorWith403() throws Exception {
        doThrow(new AccessDeniedException("Access denied")).when(ownershipService).verifyCustomerIdentity(eq("other-cust"), any());
        mockMvc.perform(get("/api/v1/customer/profile/other-cust")
                        .header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isForbidden());
    }
}
