package com.smartqueue.service;

import com.smartqueue.controller.GlobalExceptionHandler;
import com.smartqueue.dto.AnalyticsDTOs.AnalyticsDashboardResponse;
import com.smartqueue.dto.AuthDTOs.*;
import com.smartqueue.dto.BusinessRegistrationRequest;
import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.dto.WalkInDTO;
import com.smartqueue.entity.*;
import com.smartqueue.enums.*;
import com.smartqueue.repository.*;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class BackendGranularUnitTest {

    private static Validator validator;

    @Mock private SimpMessagingTemplate messagingTemplate;
    @Mock private QueueHistoryRepository queueHistoryRepository;
    @Mock private TokenRepository tokenRepository;
    @Mock private QueueRepository queueRepository;
    @Mock private BusinessRepository businessRepository;
    @Mock private QRCodeRepository qrCodeRepository;
    @Mock private QRCodeStorageService qrCodeStorageService;

    @BeforeAll
    static void initValidator() {
        validator = Validation.buildDefaultValidatorFactory().getValidator();
    }

    @Test void dto_LoginRequestBlankEmailFails() {
        LoginRequest r = new LoginRequest(); r.setEmail(""); r.setPassword("Pass123");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_LoginRequestMalformedEmailFails() {
        LoginRequest r = new LoginRequest(); r.setEmail("bad"); r.setPassword("Pass123");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_LoginRequestBlankPasswordFails() {
        LoginRequest r = new LoginRequest(); r.setEmail("a@b.com"); r.setPassword("");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_LoginRequestValidPasses() {
        LoginRequest r = new LoginRequest(); r.setEmail("a@b.com"); r.setPassword("Pass123");
        assertTrue(validator.validate(r).isEmpty());
    }
    @Test void dto_SendOtpBlankEmailFails() {
        SendOtpRequest r = new SendOtpRequest(); r.setEmail("");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_SendOtpValidEmailPasses() {
        SendOtpRequest r = new SendOtpRequest(); r.setEmail("user@smartqueue.test"); r.setRole("CUSTOMER");
        assertTrue(validator.validate(r).isEmpty());
    }
    @Test void dto_VerifyOtpLettersFailPattern() {
        VerifyOtpRequest r = new VerifyOtpRequest(); r.setEmail("a@b.com"); r.setOtp("abcdef");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_VerifyOtpFiveDigitsFailPattern() {
        VerifyOtpRequest r = new VerifyOtpRequest(); r.setEmail("a@b.com"); r.setOtp("12345");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_VerifyOtpSixDigitsPass() {
        VerifyOtpRequest r = new VerifyOtpRequest(); r.setEmail("a@b.com"); r.setOtp("123456");
        assertTrue(validator.validate(r).isEmpty());
    }
    @Test void dto_CustomerRegisterAgeZeroFails() {
        CustomerRegisterRequest r = validCust(); r.setAge(0);
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_CustomerRegisterAgeOver120Fails() {
        CustomerRegisterRequest r = validCust(); r.setAge(121);
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_CustomerRegisterBadPhoneFails() {
        CustomerRegisterRequest r = validCust(); r.setPhoneNumber("not-a-phone");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_CustomerRegisterTermsFalseFails() {
        CustomerRegisterRequest r = validCust(); r.setAgreedToTerms(false);
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_CustomerRegisterValidPasses() {
        assertTrue(validator.validate(validCust()).isEmpty());
    }
    @Test void dto_OwnerRegisterBlankAddressFails() {
        OwnerRegisterRequest r = validOwner(); r.setBusinessAddress("");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_OwnerRegisterBlankCategoryFails() {
        OwnerRegisterRequest r = validOwner(); r.setBusinessCategory("");
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_OwnerRegisterValidPasses() {
        assertTrue(validator.validate(validOwner()).isEmpty());
    }
    @Test void dto_QueueCreateBlankBusinessIdFails() {
        QueueCreateRequest r = QueueCreateRequest.builder().businessId("").name("Desk").build();
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_QueueCreateZeroCapacityFails() {
        QueueCreateRequest r = QueueCreateRequest.builder().businessId("b1").name("Desk").maximumCapacity(0).build();
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_QueueCreateZeroServiceTimeFails() {
        QueueCreateRequest r = QueueCreateRequest.builder().businessId("b1").name("Desk").averageServiceTime(0).build();
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_QueueCreateValidPasses() {
        QueueCreateRequest r = QueueCreateRequest.builder().businessId("b1").name("Desk").maximumCapacity(25).averageServiceTime(5).build();
        assertTrue(validator.validate(r).isEmpty());
    }
    @Test void dto_QueueUpdateNullServiceTimeFails() {
        QueueUpdateRequest r = QueueUpdateRequest.builder().name("Desk").maximumCapacity(10).build();
        assertFalse(validator.validate(r).isEmpty());
    }
    @Test void dto_QueueUpdateValidPasses() {
        QueueUpdateRequest r = QueueUpdateRequest.builder().name("Desk").maximumCapacity(10).averageServiceTime(5).build();
        assertTrue(validator.validate(r).isEmpty());
    }
    @Test void dto_WalkInBlankNameFails() {
        WalkInDTO w = WalkInDTO.builder().customerName("").priority("NORMAL").build();
        assertFalse(validator.validate(w).isEmpty());
    }
    @Test void dto_WalkInInvalidPriorityFails() {
        WalkInDTO w = WalkInDTO.builder().customerName("Bob").priority("SUPER_VIP").build();
        assertFalse(validator.validate(w).isEmpty());
    }
    @Test void dto_WalkInEmergencyPriorityPasses() {
        WalkInDTO w = WalkInDTO.builder().customerName("Bob").priority("EMERGENCY").build();
        assertTrue(validator.validate(w).isEmpty());
    }
    @Test void dto_BusinessRegistrationNegativeCapacityFails() {
        BusinessRegistrationRequest r = new BusinessRegistrationRequest();
        r.setBusinessName("Shop"); r.setBusinessCategory("RETAIL"); r.setMaximumQueueCapacity(-1);
        Set<ConstraintViolation<BusinessRegistrationRequest>> v = validator.validate(r);
        assertFalse(v.isEmpty());
    }
    @Test void dto_BusinessRegistrationValidPasses() {
        BusinessRegistrationRequest r = new BusinessRegistrationRequest();
        r.setBusinessName("Shop"); r.setBusinessCategory("RETAIL"); r.setBusinessEmail("shop@test.com"); r.setMaximumQueueCapacity(20); r.setDefaultServiceTime(5);
        assertTrue(validator.validate(r).isEmpty());
    }

    @Test void webSocketBroadcastService_BroadcastsQueueAndShopUpdates() {
        WebSocketBroadcastService ws = new WebSocketBroadcastService(messagingTemplate);
        ws.broadcastQueueUpdate("q-1");
        ws.broadcastShopStatusUpdate();
        verify(messagingTemplate).convertAndSend("/topic/queues/q-1", "UPDATE");
        verify(messagingTemplate).convertAndSend("/topic/shops/status", "STATUS_CHANGED");
    }

    @Test void globalExceptionHandler_MapsAuthAccessRuntimeAndUploadExceptions() {
        GlobalExceptionHandler h = new GlobalExceptionHandler();
        assertEquals(HttpStatus.UNAUTHORIZED, h.handleAuthenticationException(new BadCredentialsException("bad")).getStatusCode());
        assertEquals(HttpStatus.FORBIDDEN, h.handleAccessDeniedException(new AccessDeniedException("no")).getStatusCode());
        assertEquals(HttpStatus.BAD_REQUEST, h.handleRuntimeException(new RuntimeException("err")).getStatusCode());
        assertEquals(HttpStatus.PAYLOAD_TOO_LARGE, h.handleMaxUploadSizeException(new MaxUploadSizeExceededException(1024)).getStatusCode());
    }

    @Test void analyticsService_EmptyHistoryReturnsZeroMetrics() {
        AnalyticsService as = new AnalyticsService(queueHistoryRepository);
        when(queueHistoryRepository.findByBusinessId("empty")).thenReturn(List.of());
        AnalyticsDashboardResponse res = as.getAnalyticsDashboard("empty", "o@t.com");
        assertEquals(0L, res.getOverview().getTotalCustomersServed());
        assertEquals(0.0, res.getOverview().getAverageWaitTimeMinutes());
        assertTrue(res.getDailyTrends().isEmpty());
    }

    @Test void analyticsService_MultipleDaysSortsDailyTrendsChronologically() {
        AnalyticsService as = new AnalyticsService(queueHistoryRepository);
        QueueHistory day2 = QueueHistory.builder().status("COMPLETED").waitingTimeMinutes(10).joinedTime(LocalDateTime.of(2026, 12, 10, 10, 0)).build();
        QueueHistory day1 = QueueHistory.builder().status("COMPLETED").waitingTimeMinutes(6).joinedTime(LocalDateTime.of(2026, 12, 9, 10, 0)).build();
        when(queueHistoryRepository.findByBusinessId("b1")).thenReturn(List.of(day2, day1));
        AnalyticsDashboardResponse res = as.getAnalyticsDashboard("b1", "o@t.com");
        assertEquals("2026-12-09", res.getDailyTrends().get(0).getDate());
        assertEquals("2026-12-10", res.getDailyTrends().get(1).getDate());
    }

    @Test void reportService_FiltersOutNonTodayRecords() {
        ReportService rs = new ReportService(queueHistoryRepository);
        QueueHistory yesterday = QueueHistory.builder().status("COMPLETED").completionTime(LocalDateTime.now().minusDays(1)).build();
        when(queueHistoryRepository.findByBusinessId("b1")).thenReturn(List.of(yesterday));
        var daily = rs.getDailyReport("b1");
        assertEquals(0, daily.get("totalRecords"));
        assertEquals(0L, daily.get("totalServed"));
    }

    @Test void qrCodeService_DuplicateActiveShopQrThrows() {
        QRCodeService qrs = new QRCodeService(qrCodeRepository, businessRepository, queueRepository, qrCodeStorageService);
        Business biz = Business.builder().id("b1").ownerId("o1").build();
        when(businessRepository.findByOwnerId("o1")).thenReturn(Optional.of(biz));
        when(qrCodeRepository.findByBusinessIdAndTypeAndStatus("b1", QRCodeType.SHOP, QRCodeStatus.ACTIVE)).thenReturn(Optional.of(new QRCode()));
        assertThrows(RuntimeException.class, () -> qrs.generateShopQRCode("o1"));
    }

    @Test void qrCodeService_GenerateQueueQrWrongBusinessThrows() {
        QRCodeService qrs = new QRCodeService(qrCodeRepository, businessRepository, queueRepository, qrCodeStorageService);
        Business biz = Business.builder().id("b1").ownerId("o1").build();
        Queue q = Queue.builder().id("q1").businessId("b2").build();
        when(businessRepository.findByOwnerId("o1")).thenReturn(Optional.of(biz));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        assertThrows(RuntimeException.class, () -> qrs.generateQueueQRCode("o1", "q1"));
    }

    @Test void qrCodeService_ChangeStatusDeactivatesActiveQr() {
        QRCodeService qrs = new QRCodeService(qrCodeRepository, businessRepository, queueRepository, qrCodeStorageService);
        QRCode qr = QRCode.builder().qrId("QR-1").businessId("b1").status(QRCodeStatus.ACTIVE).createdBy("o1").build();
        when(qrCodeRepository.findByQrId("QR-1")).thenReturn(Optional.of(qr));
        when(qrCodeRepository.save(any(QRCode.class))).thenAnswer(i -> i.getArgument(0));
        when(businessRepository.findById("b1")).thenReturn(Optional.empty());
        var res = qrs.changeQRCodeStatus("o1", "QR-1", QRCodeStatus.INACTIVE);
        assertEquals(QRCodeStatus.INACTIVE, res.getStatus());
        assertNotNull(qr.getDeactivatedAt());
    }

    @Test void qrCodeService_RegenerateUnauthorizedThrows() {
        QRCodeService qrs = new QRCodeService(qrCodeRepository, businessRepository, queueRepository, qrCodeStorageService);
        QRCode qr = QRCode.builder().qrId("QR-1").createdBy("o1").build();
        when(qrCodeRepository.findByQrId("QR-1")).thenReturn(Optional.of(qr));
        assertThrows(RuntimeException.class, () -> qrs.regenerateQRCode("intruder", "QR-1"));
    }

    @Test void enum_QueueStatusValuesComplete() {
        assertEquals(5, QueueStatus.values().length);
        assertNotNull(QueueStatus.valueOf("DRAFT"));
        assertNotNull(QueueStatus.valueOf("ACTIVE"));
        assertNotNull(QueueStatus.valueOf("PAUSED"));
        assertNotNull(QueueStatus.valueOf("CLOSED"));
        assertNotNull(QueueStatus.valueOf("INACTIVE"));
    }

    @Test void enum_TokenStatusValuesComplete() {
        assertTrue(TokenStatus.values().length >= 8);
        assertNotNull(TokenStatus.valueOf("WAITING"));
        assertNotNull(TokenStatus.valueOf("SERVING"));
        assertNotNull(TokenStatus.valueOf("RECOVERY"));
        assertNotNull(TokenStatus.valueOf("EXITED"));
    }

    @Test void enum_CustomerTypeValuesComplete() {
        assertEquals(3, CustomerType.values().length);
        assertNotNull(CustomerType.valueOf("ONLINE"));
        assertNotNull(CustomerType.valueOf("WALK_IN"));
        assertNotNull(CustomerType.valueOf("RECOVERY"));
    }

    @Test void enum_QRCodeTypeAndStatusComplete() {
        assertEquals(2, QRCodeType.values().length);
        assertEquals(3, QRCodeStatus.values().length);
    }

    @Test void tokenService_GetActiveTokensDelegatesSortedOrder() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, null, null, null, businessRepository);
        Token t = Token.builder().tokenId("t1").queueId("q1").status(TokenStatus.WAITING).position(1).build();
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of(t));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(Queue.builder().id("q1").name("Main").build()));
        var list = ts.getActiveTokens("q1");
        assertEquals(1, list.size());
        assertEquals("Main", list.get(0).getQueueName());
    }

    @Test void tokenService_HoldCompletedTokenThrows() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, null, null, null, businessRepository);
        Queue q = Queue.builder().id("q1").ownerId("o1").build();
        Token t = Token.builder().tokenId("t1").queueId("q1").status(TokenStatus.COMPLETED).build();
        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(t));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        assertThrows(RuntimeException.class, () -> ts.holdToken("t1", "o1"));
    }

    @Test void tokenService_ResumeNonHoldTokenThrows() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, null, null, null, businessRepository);
        Queue q = Queue.builder().id("q1").ownerId("o1").build();
        Token t = Token.builder().tokenId("t1").queueId("q1").status(TokenStatus.WAITING).build();
        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(t));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        assertThrows(RuntimeException.class, () -> ts.resumeToken("t1", "o1"));
    }

    @Test void tokenService_CompleteAlreadyCompletedThrows() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, null, null, null, businessRepository);
        Queue q = Queue.builder().id("q1").ownerId("o1").build();
        Token t = Token.builder().tokenId("t1").queueId("q1").status(TokenStatus.COMPLETED).build();
        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(t));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        assertThrows(RuntimeException.class, () -> ts.completeToken("t1", "o1"));
    }

    private static CustomerRegisterRequest validCust() {
        CustomerRegisterRequest r = new CustomerRegisterRequest();
        r.setName("Alice"); r.setUsername("alice"); r.setEmail("alice@test.com");
        r.setPassword("Pass@123"); r.setConfirmPassword("Pass@123");
        r.setAge(25); r.setPhoneNumber("+15551234567"); r.setAgreedToTerms(true);
        return r;
    }

    private static OwnerRegisterRequest validOwner() {
        OwnerRegisterRequest r = new OwnerRegisterRequest();
        r.setOwnerName("Bob"); r.setEmail("bob@test.com");
        r.setPassword("Pass@123"); r.setConfirmPassword("Pass@123");
        r.setBusinessName("Bob Clinic"); r.setBusinessCategory("CLINIC"); r.setBusinessAddress("100 Main St");
        return r;
    }
}
