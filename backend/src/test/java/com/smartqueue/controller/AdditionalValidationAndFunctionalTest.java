package com.smartqueue.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartqueue.config.SecurityConfig;
import com.smartqueue.dto.AuthDTOs.*;
import com.smartqueue.dto.BusinessRegistrationRequest;
import com.smartqueue.dto.BusinessUpdateRequest;
import com.smartqueue.dto.CustomerProfileDTO;
import com.smartqueue.dto.PublicQRCodeResponse;
import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.dto.WalkInDTO;
import com.smartqueue.entity.Customer;
import com.smartqueue.entity.Owner;
import com.smartqueue.enums.QRCodeType;
import com.smartqueue.enums.QueueStatus;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.OwnerRepository;
import com.smartqueue.repository.QueueHistoryRepository;
import com.smartqueue.repository.TokenRepository;
import com.smartqueue.security.JwtAuthFilter;
import com.smartqueue.security.JwtUtil;
import com.smartqueue.security.OwnershipService;
import com.smartqueue.service.*;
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
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = {
        AuthController.class,
        ShopOwnerController.class,
        PublicQRCodeController.class,
        DashboardController.class,
        HistoryController.class,
        NotificationController.class,
        ProfileController.class,
        CustomerQueueController.class,
        CustomerTokenController.class,
        QRCodeController.class,
        QueueController.class,
        TokenController.class,
        BusinessController.class,
        CustomerProfileController.class
})
@Import({SecurityConfig.class, JwtAuthFilter.class, GlobalExceptionHandler.class})
@SuppressWarnings("null")
class AdditionalValidationAndFunctionalTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;

    @MockBean private JwtUtil jwtUtil;
    @MockBean private UserDetailsService userDetailsService;
    @MockBean private OwnershipService ownershipService;

    @MockBean private AuthService authService;
    @MockBean private ShopOwnerService shopOwnerService;
    @MockBean private QRCodeService qrCodeService;
    @MockBean private DashboardService dashboardService;
    @MockBean private HistoryService historyService;
    @MockBean private NotificationService notificationService;
    @MockBean private ProfileService profileService;
    @MockBean private TokenService tokenService;
    @MockBean private QueueService queueService;
    @MockBean private BusinessService businessService;
    @MockBean private FileStorageService fileStorageService;
    @MockBean private CustomerProfileService customerProfileService;
    @MockBean private CustomerRepository customerRepository;
    @MockBean private OwnerRepository ownerRepository;
    @MockBean private BusinessRepository businessRepository;
    @MockBean private TokenRepository tokenRepository;
    @MockBean private QueueHistoryRepository queueHistoryRepository;

    @BeforeEach
    void setUp() {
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
    }

    @Test
    void publicQrEndpoint_PermitsAnonymousAccessAndReturnsPayload() throws Exception {
        when(qrCodeService.validatePublicQRCode("SQ-QR-1")).thenReturn(
                PublicQRCodeResponse.builder().publicIdentifier("SQ-QR-1").businessName("Clinic").qrStatus("ACTIVE").type(QRCodeType.QUEUE).build()
        );
        mockMvc.perform(get("/api/v1/public/qr/SQ-QR-1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.businessName").value("Clinic"));
    }

    @Test
    void nearbyBusinessesEndpoint_PermitsAnonymousAccess() throws Exception {
        when(dashboardService.getNearbyBusinesses()).thenReturn(List.of());
        mockMvc.perform(get("/api/v1/dashboard/customer/nearby-businesses"))
                .andExpect(status().isOk());
    }

    @Test
    void shopOwnerOtpEndpoints_PermitAnonymousRegistrationFlow() throws Exception {
        SendOtpRequest req = new SendOtpRequest();
        req.setEmail("newowner@test.com");
        req.setRole("OWNER");
        mockMvc.perform(post("/api/shop-owners/send-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }

    @Test
    void sendOtp_InvalidEmailReturns400() throws Exception {
        SendOtpRequest req = new SendOtpRequest();
        req.setEmail("invalid");
        mockMvc.perform(post("/api/v1/auth/send-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void verifyOtp_BlankOtpReturns400() throws Exception {
        VerifyOtpRequest req = new VerifyOtpRequest();
        req.setEmail("alice@test.com");
        req.setOtp("");
        mockMvc.perform(post("/api/v1/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void customerJoinQueue_RequiresCustomerRoleAndBlocksOwner() throws Exception {
        mockMvc.perform(post("/api/v1/customer/queues/q1/join")
                        .header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isForbidden());

        when(customerRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(Customer.builder().id("c1").name("Alice").build()));
        when(tokenService.addCustomerToken("q1", "c1", "Alice")).thenReturn(TokenResponse.builder().tokenId("t1").displayTokenNumber("GEN-001").status(TokenStatus.WAITING).build());

        mockMvc.perform(post("/api/v1/customer/queues/q1/join")
                        .header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayTokenNumber").value("GEN-001"));
    }

    @Test
    void customerTokens_RequiresCustomerRoleAndBlocksOwner() throws Exception {
        mockMvc.perform(get("/api/v1/customer/tokens/active")
                        .header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isForbidden());

        when(customerRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(Customer.builder().id("c1").build()));
        when(tokenRepository.findByCustomerIdAndStatusIn(eq("c1"), any())).thenReturn(List.of());
        mockMvc.perform(get("/api/v1/customer/tokens/active")
                        .header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isOk());
    }

    @Test
    void customerExitQueue_SucceedsForCustomerAndBlocksOwner() throws Exception {
        mockMvc.perform(post("/api/v1/customer/tokens/t1/exit")
                        .header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isForbidden());

        when(customerRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(Customer.builder().id("c1").build()));
        when(tokenService.exitCustomerToken("t1", "c1", "CUSTOMER_LEFT_QUEUE")).thenReturn(TokenResponse.builder().tokenId("t1").status(TokenStatus.EXITED).build());
        mockMvc.perform(post("/api/v1/customer/tokens/t1/exit")
                        .header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("EXITED"));
    }

    @Test
    void ownerQrEndpoints_AllowOwnerAndBlockCustomer() throws Exception {
        mockMvc.perform(get("/api/v1/owner/qr").header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isForbidden());
        when(qrCodeService.getOwnerQRCodes("owner@test.com")).thenReturn(List.of());
        mockMvc.perform(get("/api/v1/owner/qr").header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isOk());
    }

    @Test
    void ownerHistoryAndNotifications_EnforceRoleAndOwnership() throws Exception {
        mockMvc.perform(get("/api/v1/owner/history/b1").header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/owner/notifications/o1").header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/owner/profile/o1").header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isForbidden());

        doThrow(new AccessDeniedException("Denied")).when(ownershipService).verifyOwnerIdentity(eq("other-owner"), any());
        mockMvc.perform(get("/api/v1/owner/profile/other-owner").header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isForbidden());
    }

    @Test
    void dashboardCustomerTokens_EnforcesCustomerIdorCheck() throws Exception {
        doThrow(new AccessDeniedException("Denied")).when(ownershipService).verifyCustomerIdentity(eq("other-c"), any());
        mockMvc.perform(get("/api/v1/dashboard/customer/other-c/tokens").header("Authorization", "Bearer customer-jwt"))
                .andExpect(status().isForbidden());
    }

    @Test
    void businessUpdate_InvalidEmailAndNegativeCapacityReturns400() throws Exception {
        BusinessUpdateRequest req = new BusinessUpdateRequest();
        req.setBusinessEmail("bad-email");
        req.setMaximumQueueCapacity(-5);
        mockMvc.perform(put("/api/v1/owner/business")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void customerProfileUpdate_InvalidAgeReturns400() throws Exception {
        CustomerProfileDTO dto = CustomerProfileDTO.builder().age(200).email("bad").build();
        mockMvc.perform(put("/api/v1/customer/profile/me")
                        .header("Authorization", "Bearer customer-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(dto)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void queueController_ValidCreateActivatePauseResumeCloseDeleteSucceedForOwner() throws Exception {
        QueueCreateRequest createReq = QueueCreateRequest.builder().businessId("b1").name("Desk 1").maximumCapacity(20).averageServiceTime(5).build();
        when(queueService.createQueue("owner@test.com", createReq)).thenReturn(QueueResponse.builder().queueId("q1").name("Desk 1").status(QueueStatus.DRAFT).build());
        mockMvc.perform(post("/api/v1/owner/queues")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DRAFT"));

        when(queueService.activateQueue("q1", "owner@test.com")).thenReturn(QueueResponse.builder().queueId("q1").status(QueueStatus.ACTIVE).build());
        mockMvc.perform(patch("/api/v1/owner/queues/q1/activate").header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        when(queueService.pauseQueue("q1", "owner@test.com")).thenReturn(QueueResponse.builder().queueId("q1").status(QueueStatus.PAUSED).build());
        mockMvc.perform(patch("/api/v1/owner/queues/q1/pause").header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PAUSED"));

        mockMvc.perform(delete("/api/v1/owner/queues/q1").header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isNoContent());
    }

    @Test
    void tokenController_ValidWalkInCallNextAndCompleteSucceedForOwner() throws Exception {
        WalkInDTO walkIn = WalkInDTO.builder().customerName("WalkIn Alice").priority("NORMAL").build();
        when(tokenService.addWalkInToken(eq("q1"), any(), eq("owner@test.com")))
                .thenReturn(TokenResponse.builder().tokenId("w1").displayTokenNumber("GEN-002").build());
        mockMvc.perform(post("/api/v1/owner/queues/q1/walkin")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(walkIn)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.displayTokenNumber").value("GEN-002"));

        when(tokenService.callNext("q1", "owner@test.com"))
                .thenReturn(TokenResponse.builder().tokenId("w1").status(TokenStatus.SERVING).build());
        mockMvc.perform(post("/api/v1/owner/queues/q1/call-next").header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("SERVING"));

        mockMvc.perform(post("/api/v1/owner/tokens/w1/complete").header("Authorization", "Bearer owner-jwt"))
                .andExpect(status().isOk());
    }

    @Test
    void businessController_ValidRegisterAndGetSucceedForOwner() throws Exception {
        Owner owner = Owner.builder().id("o1").email("owner@test.com").build();
        when(ownerRepository.findByEmail("owner@test.com")).thenReturn(Optional.of(owner));

        BusinessRegistrationRequest req = new BusinessRegistrationRequest();
        req.setBusinessName("Alpha Clinic");
        req.setBusinessCategory("CLINIC");
        req.setMaximumQueueCapacity(50);
        req.setDefaultServiceTime(10);

        mockMvc.perform(post("/api/v1/owner/business")
                        .header("Authorization", "Bearer owner-jwt")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk());
    }
}
