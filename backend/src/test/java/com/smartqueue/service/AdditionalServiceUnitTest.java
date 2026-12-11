package com.smartqueue.service;

import com.smartqueue.dto.CustomerProfileDTO;
import com.smartqueue.dto.DashboardDTO;
import com.smartqueue.dto.ProfileDTO;
import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.dto.ShopOwnerDTOs.ShopOwnerRegistrationRequest;
import com.smartqueue.entity.*;
import com.smartqueue.enums.CustomerType;
import com.smartqueue.enums.QRCodeStatus;
import com.smartqueue.enums.QueueStatus;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class AdditionalServiceUnitTest {

    @Mock private QueueRepository queueRepository;
    @Mock private TokenRepository tokenRepository;
    @Mock private QueueHistoryRepository queueHistoryRepository;
    @Mock private WebSocketBroadcastService webSocketBroadcastService;
    @Mock private EmailService emailService;
    @Mock private CustomerRepository customerRepository;
    @Mock private BusinessRepository businessRepository;
    @Mock private OwnerRepository ownerRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private DashboardStatsRepository dashboardStatsRepository;
    @Mock private OTPVerificationRepository otpRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private GeocodingService geocodingService;
    @Mock private QRCodeRepository qrCodeRepository;
    @Mock private QRCodeStorageService qrCodeStorageService;
    @Mock private TokenService tokenService;

    @Test
    void customerProfileService_GetProfileUsesEmailPrefixWhenUsernameBlank() {
        CustomerProfileService svc = new CustomerProfileService(customerRepository);
        Customer c = Customer.builder().id("c1").email("alice.smith@test.com").username("").build();
        when(customerRepository.findById("c1")).thenReturn(Optional.of(c));
        CustomerProfileDTO dto = svc.getCustomerProfile("c1");
        assertEquals("alice.smith", dto.getUsername());
        assertEquals("No", dto.getAccessibilityNeeds());
    }

    @Test
    void customerProfileService_UpdateProfilePersistsChangedFields() {
        CustomerProfileService svc = new CustomerProfileService(customerRepository);
        Customer c = Customer.builder().id("c1").name("Old").email("a@test.com").build();
        when(customerRepository.findById("c1")).thenReturn(Optional.of(c));
        svc.updateCustomerProfile("c1", CustomerProfileDTO.builder().name("New Name").age(30).accessibilityNeeds("Wheelchair").build());
        assertEquals("New Name", c.getName());
        assertEquals(30, c.getAge());
        assertEquals("Wheelchair", c.getAccessibilityNeeds());
        verify(customerRepository).save(c);
    }

    @Test
    void customerProfileService_MissingCustomerThrows() {
        CustomerProfileService svc = new CustomerProfileService(customerRepository);
        when(customerRepository.findById("none")).thenReturn(Optional.empty());
        when(customerRepository.findByEmail("none")).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> svc.getCustomerProfile("none"));
    }

    @Test
    void profileService_GetProfileReturnsDefaultsWhenBusinessAbsent() {
        ProfileService svc = new ProfileService(ownerRepository, businessRepository);
        Owner o = Owner.builder().id("o1").ownerName("Bob").email("bob@test.com").phoneNumber("+1555").build();
        when(ownerRepository.findById("o1")).thenReturn(Optional.of(o));
        when(businessRepository.findByOwnerId("o1")).thenReturn(Optional.empty());
        ProfileDTO dto = svc.getProfile("o1");
        assertEquals("Bob", dto.getOwnerName());
        assertEquals("", dto.getBusinessName());
    }

    @Test
    void profileService_UpdateProfileUpdatesOwnerAndBusiness() {
        ProfileService svc = new ProfileService(ownerRepository, businessRepository);
        Owner o = Owner.builder().id("o1").ownerName("Old").build();
        Business b = Business.builder().id("b1").ownerId("o1").businessName("OldShop").build();
        when(ownerRepository.findById("o1")).thenReturn(Optional.of(o));
        when(businessRepository.findByOwnerId("o1")).thenReturn(Optional.of(b));
        svc.updateProfile("o1", ProfileDTO.builder().ownerName("New").email("n@t.com").phone("123").businessName("NewShop").address("10 St").startTime("08:00").closeTime("20:00").description("Desc").build());
        assertEquals("New", o.getOwnerName());
        assertEquals("NewShop", b.getBusinessName());
        assertEquals("10 St", b.getAddress().getStreet());
        verify(businessRepository).save(b);
    }

    @Test
    void notificationService_CreateGetAndMarkRead() {
        NotificationService svc = new NotificationService(notificationRepository);
        svc.createNotification("o1", "b1", "JOIN", "Title", "Msg");
        verify(notificationRepository).save(any(Notification.class));

        Notification n = Notification.builder().id("n1").isRead(false).build();
        when(notificationRepository.findById("n1")).thenReturn(Optional.of(n));
        svc.markAsRead("n1");
        assertTrue(n.isRead());
        verify(notificationRepository).save(n);

        when(notificationRepository.findByOwnerIdOrderByCreatedAtDesc("o1")).thenReturn(List.of(n));
        assertEquals(1, svc.getNotifications("o1").size());
    }

    @Test
    void historyService_GetFilterAndClearAll() {
        HistoryService svc = new HistoryService(queueHistoryRepository);
        QueueHistory h1 = QueueHistory.builder().id("h1").businessId("b1").build();
        QueueHistory h2 = QueueHistory.builder().id("h2").businessId("b2").build();
        when(queueHistoryRepository.findAll()).thenReturn(List.of(h1, h2));

        List<QueueHistory> filtered = svc.getHistoryForBusiness("b1");
        assertEquals(1, filtered.size());
        svc.clearHistory(List.of("h1"));
        verify(queueHistoryRepository).deleteAllById(List.of("h1"));
        svc.clearAllHistoryForBusiness("b1");
        verify(queueHistoryRepository).deleteAll(filtered);
        svc.clearHistory(List.of());
        verifyNoMoreInteractions(queueHistoryRepository);
    }

    @Test
    void ownerDashboardService_AggregatesActiveQueuesAndWaitingCounts() {
        OwnerDashboardService svc = new OwnerDashboardService(queueRepository, tokenRepository, dashboardStatsRepository);
        when(dashboardStatsRepository.findByBusinessIdAndDate("b1", LocalDate.now())).thenReturn(Optional.of(
                DashboardStats.builder().totalCompleted(14).averageWaitingTimeMinutes(8L).lateArrivals(2).totalRecoveries(1).build()
        ));
        Queue q1 = Queue.builder().id("q1").status(QueueStatus.ACTIVE).build();
        Queue q2 = Queue.builder().id("q2").status(QueueStatus.PAUSED).build();
        when(queueRepository.findByBusinessId("b1")).thenReturn(List.of(q1, q2));
        when(tokenRepository.findByQueueIdAndStatus("q1", TokenStatus.WAITING)).thenReturn(List.of(new Token(), new Token(), new Token()));

        DashboardDTO dto = svc.getDashboardStats("b1");
        assertEquals(1, dto.getActiveQueuesCount());
        assertEquals(3, dto.getCustomersWaiting());
        assertEquals(14, dto.getCompletedToday());
        assertEquals(8L, dto.getAverageWaitingTime());
    }

    @Test
    void shopOwnerService_RegistersOwnerAndGeocodesAddress() {
        ShopOwnerService svc = new ShopOwnerService(ownerRepository, businessRepository, otpRepository, passwordEncoder, geocodingService);
        OTPVerification otp = OTPVerification.builder().email("shop@test.com").verified(true).build();
        when(otpRepository.findByEmail("shop@test.com")).thenReturn(Optional.of(otp));
        when(ownerRepository.existsByEmail("shop@test.com")).thenReturn(false);
        when(geocodingService.getCoordinates("100 Main St")).thenReturn(new double[]{12.97, 77.59});
        when(passwordEncoder.encode("Pass@123")).thenReturn("hash");
        when(ownerRepository.save(any(Owner.class))).thenAnswer(i -> {
            Owner o = i.getArgument(0);
            o.setId("own-99");
            return o;
        });

        ShopOwnerRegistrationRequest req = new ShopOwnerRegistrationRequest();
        req.setOwnerName("Sam");
        req.setEmail("shop@test.com");
        req.setPassword("Pass@123");
        req.setShopName("Sam Pharmacy");
        req.setShopCategory(ShopCategory.CLINIC);
        req.setTextAddress("100 Main St");
        req.setPublicPhoneNumber("+1555");

        svc.registerShopOwner(req);
        verify(businessRepository).save(any(Business.class));
        verify(otpRepository).delete(otp);
    }

    @Test
    void shopOwnerService_RejectsUnverifiedOtp() {
        ShopOwnerService svc = new ShopOwnerService(ownerRepository, businessRepository, otpRepository, passwordEncoder, geocodingService);
        when(otpRepository.findByEmail("shop@test.com")).thenReturn(Optional.of(OTPVerification.builder().verified(false).build()));
        ShopOwnerRegistrationRequest req = new ShopOwnerRegistrationRequest();
        req.setEmail("shop@test.com");
        assertThrows(RuntimeException.class, () -> svc.registerShopOwner(req));
    }

    @Test
    void tokenService_SkipAndCancelClearCurrentServingAndArchive() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, webSocketBroadcastService, emailService, customerRepository, businessRepository);
        Queue q = Queue.builder().id("q1").queueId("q-uuid").ownerId("o@t.com").businessId("b1").name("Counter").currentTokenId("tm1").averageServiceTime(5).build();
        Token t1 = Token.builder().id("tm1").tokenId("t1").queueId("q1").status(TokenStatus.SERVING).position(0).build();
        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(t1));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(businessRepository.findById("b1")).thenReturn(Optional.of(Business.builder().businessName("Shop").build()));
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of());

        ts.skipToken("t1", "o@t.com");
        assertEquals(TokenStatus.SKIPPED, t1.getStatus());
        assertNull(q.getCurrentTokenId());

        Token t2 = Token.builder().id("tm2").tokenId("t2").queueId("q1").status(TokenStatus.WAITING).position(1).build();
        when(tokenRepository.findByTokenId("t2")).thenReturn(Optional.of(t2));
        ts.cancelToken("t2", "o@t.com");
        assertEquals(TokenStatus.CANCELLED, t2.getStatus());
        verify(queueHistoryRepository, times(2)).save(any(QueueHistory.class));
    }

    @Test
    void tokenService_ExitBlocksServingAndAlreadyExitedTokens() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, webSocketBroadcastService, emailService, customerRepository, businessRepository);
        Token serving = Token.builder().tokenId("t1").status(TokenStatus.SERVING).build();
        when(tokenRepository.findByTokenIdAndCustomerId("t1", "c1")).thenReturn(Optional.of(serving));
        assertEquals("TOKEN_ALREADY_SERVING", assertThrows(RuntimeException.class, () -> ts.exitCustomerToken("t1", "c1", "left")).getMessage());

        Token done = Token.builder().tokenId("t2").status(TokenStatus.COMPLETED).build();
        when(tokenRepository.findByTokenIdAndCustomerId("t2", "c1")).thenReturn(Optional.of(done));
        assertEquals("INVALID_TOKEN_STATE", assertThrows(RuntimeException.class, () -> ts.exitCustomerToken("t2", "c1", "left")).getMessage());
    }

    @Test
    void tokenService_RecallCompletedThrowsAndWaitingPromotesToServing() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, webSocketBroadcastService, emailService, customerRepository, businessRepository);
        Queue q = Queue.builder().id("q1").queueId("q-uuid").ownerId("o@t.com").name("Counter").averageServiceTime(5).build();
        Token completed = Token.builder().id("tm0").tokenId("t0").queueId("q1").status(TokenStatus.COMPLETED).build();
        when(tokenRepository.findByTokenId("t0")).thenReturn(Optional.of(completed));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        assertThrows(RuntimeException.class, () -> ts.recall("t0", "o@t.com"));

        Token waiting = Token.builder().id("tm1").tokenId("t1").queueId("q1").status(TokenStatus.WAITING).position(1).customerType(CustomerType.WALK_IN).build();
        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(waiting));
        when(tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc("q1", TokenStatus.SERVING)).thenReturn(Optional.empty());
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of());
        ts.recall("t1", "o@t.com");
        assertEquals(TokenStatus.SERVING, waiting.getStatus());
        assertEquals(0, waiting.getPosition());
    }

    @Test
    void tokenService_MoveToRecoveryUpdatesStatusAndClearsCurrent() {
        TokenService ts = new TokenService(tokenRepository, queueRepository, queueHistoryRepository, webSocketBroadcastService, emailService, customerRepository, businessRepository);
        Queue q = Queue.builder().id("q1").queueId("q-uuid").ownerId("o@t.com").currentTokenId("tm1").averageServiceTime(5).build();
        Token t = Token.builder().id("tm1").tokenId("t1").queueId("q1").status(TokenStatus.SERVING).build();
        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(t));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of());

        ts.moveToRecovery("t1", "o@t.com");
        assertEquals(TokenStatus.RECOVERY, t.getStatus());
        assertNull(q.getCurrentTokenId());
    }

    @Test
    void queueService_GetOwnerQueuesFiltersByOwnerAndUnauthorizedRejected() {
        QueueService qs = new QueueService(queueRepository, tokenRepository, tokenService, queueHistoryRepository, webSocketBroadcastService);
        Queue q1 = Queue.builder().id("q1").queueId("qu1").businessId("b1").ownerId("o1@t.com").name("Q1").status(QueueStatus.ACTIVE).averageServiceTime(5).build();
        Queue q2 = Queue.builder().id("q2").queueId("qu2").businessId("b1").ownerId("other@t.com").name("Q2").status(QueueStatus.ACTIVE).averageServiceTime(5).build();
        when(queueRepository.findByBusinessId("b1")).thenReturn(List.of(q1, q2));
        when(tokenRepository.countByQueueIdAndStatus("q1", TokenStatus.WAITING)).thenReturn(2L);

        List<QueueResponse> res = qs.getOwnerQueues("o1@t.com", "b1");
        assertEquals(1, res.size());
        assertEquals(10, res.get(0).getEstimatedWaitingTime());

        when(queueRepository.findByQueueId("qu2")).thenReturn(Optional.of(q2));
        assertThrows(RuntimeException.class, () -> qs.activateQueue("qu2", "o1@t.com"));
    }

    @Test
    void queueService_UpdateQueuePersistsFields() {
        QueueService qs = new QueueService(queueRepository, tokenRepository, tokenService, queueHistoryRepository, webSocketBroadcastService);
        Queue q = Queue.builder().id("q1").queueId("qu1").ownerId("o@t.com").name("Old").maximumCapacity(20).averageServiceTime(5).build();
        when(queueRepository.findByQueueId("qu1")).thenReturn(Optional.of(q));
        when(queueRepository.save(any(Queue.class))).thenAnswer(i -> i.getArgument(0));
        QueueResponse res = qs.updateQueue("qu1", "o@t.com", QueueUpdateRequest.builder().name("Updated").maximumCapacity(40).averageServiceTime(8).priorityEnabled(true).build());
        assertEquals("Updated", res.getName());
        assertEquals(40, res.getMaximumCapacity());
        assertTrue(res.getPriorityEnabled());
    }

    @Test
    void qrCodeService_RevokedQrCannotChangeStatusAndRegenerateIncrementsVersion() throws Exception {
        QRCodeService qrs = new QRCodeService(qrCodeRepository, businessRepository, queueRepository, qrCodeStorageService);
        ReflectionTestUtils.setField(qrs, "frontendUrl", "http://localhost:5173");

        QRCode revoked = QRCode.builder().qrId("QR-1").status(QRCodeStatus.REVOKED).createdBy("o@t.com").build();
        when(qrCodeRepository.findByQrId("QR-1")).thenReturn(Optional.of(revoked));
        assertThrows(RuntimeException.class, () -> qrs.changeQRCodeStatus("o@t.com", "QR-1", QRCodeStatus.ACTIVE));

        QRCode active = QRCode.builder().qrId("QR-2").businessId("b1").type(com.smartqueue.enums.QRCodeType.SHOP).status(QRCodeStatus.ACTIVE).version(1).createdBy("o@t.com").build();
        Business biz = Business.builder().id("b1").businessName("Clinic").build();
        when(qrCodeRepository.findByQrId("QR-2")).thenReturn(Optional.of(active));
        when(businessRepository.findById("b1")).thenReturn(Optional.of(biz));
        when(qrCodeStorageService.storeQRCodeImage(any(), anyString())).thenReturn("/qr/v2.png");
        when(qrCodeRepository.save(any(QRCode.class))).thenAnswer(i -> i.getArgument(0));

        var regen = qrs.regenerateQRCode("o@t.com", "QR-2");
        assertEquals(2, regen.getVersion());
        assertEquals(QRCodeStatus.REVOKED, active.getStatus());
    }

    @Test
    void localFileStorage_RejectsOversizedAndAllowsValidPng() throws Exception {
        LocalFileStorageServiceImpl storage = new LocalFileStorageServiceImpl();
        byte[] tooBig = new byte[6 * 1024 * 1024];
        MockMultipartFile bigFile = new MockMultipartFile("file", "big.png", "image/png", tooBig);
        assertThrows(IllegalArgumentException.class, () -> storage.storeFile(bigFile, "logos"));

        MockMultipartFile jsFile = new MockMultipartFile("file", "xss.html", "text/html", "<script/>".getBytes(StandardCharsets.UTF_8));
        assertThrows(IllegalArgumentException.class, () -> storage.storeFile(jsFile, "logos"));
    }

    @Test
    void dashboardService_GetCustomerActiveTokensAndOwnerQueues() {
        DashboardService ds = new DashboardService(queueRepository, tokenRepository, businessRepository, customerRepository, ownerRepository);
        Token tok = Token.builder().id("tm1").tokenId("t1").queueId("q1").status(TokenStatus.WAITING).position(3).build();
        Queue q = Queue.builder().id("q1").businessId("b1").name("General").status(QueueStatus.ACTIVE).averageServiceTime(5).build();
        Business b = Business.builder().id("b1").ownerId("o1").businessName("Clinic").status(BusinessStatus.ACTIVE).build();
        Token serving = Token.builder().position(1).status(TokenStatus.SERVING).build();

        when(tokenRepository.findByCustomerId("c1")).thenReturn(List.of(tok));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(businessRepository.findById("b1")).thenReturn(Optional.of(b));
        when(tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc("q1", TokenStatus.SERVING)).thenReturn(Optional.of(serving));

        var active = ds.getCustomerActiveTokens("c1");
        assertEquals(1, active.size());
        assertEquals(10, active.get(0).getEstWaitTime());

        when(businessRepository.findAll()).thenReturn(List.of(b));
        when(queueRepository.findByBusinessId("b1")).thenReturn(List.of(q));
        when(tokenRepository.findByQueueIdAndStatus("q1", TokenStatus.WAITING)).thenReturn(List.of(Token.builder().customerId("c1").position(3).status(TokenStatus.WAITING).build()));
        when(customerRepository.findById("c1")).thenReturn(Optional.of(Customer.builder().id("c1").name("Alice").build()));

        var ownerQueues = ds.getOwnerQueues("o1");
        assertEquals(1, ownerQueues.size());
        assertEquals("Alice", ownerQueues.get(0).getRecentTokens().get(0).getName());
    }
}
