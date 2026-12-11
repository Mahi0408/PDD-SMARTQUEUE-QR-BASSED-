package com.smartqueue.service;

import com.smartqueue.dto.AnalyticsDTOs.AnalyticsDashboardResponse;
import com.smartqueue.dto.DashboardDTOs.NearbyBusinessDTO;
import com.smartqueue.dto.PublicQRCodeResponse;
import com.smartqueue.dto.QRCodeResponse;
import com.smartqueue.dto.ShopOwnerAccessDTOs.CustomerProfileDTO;
import com.smartqueue.dto.ShopOwnerAccessDTOs.MessageRequestDTO;
import com.smartqueue.entity.*;
import com.smartqueue.enums.CustomerType;
import com.smartqueue.enums.QRCodeStatus;
import com.smartqueue.enums.QRCodeType;
import com.smartqueue.enums.QueueStatus;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.*;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.awt.image.BufferedImage;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class RecoveryQRAndServicesTest {

    @Mock private TokenRepository tokenRepository;
    @Mock private QueueRepository queueRepository;
    @Mock private QueueHistoryRepository queueHistoryRepository;
    @Mock private EmailService emailService;
    @Mock private CustomerRepository customerRepository;
    @Mock private WebSocketBroadcastService webSocketBroadcastService;
    @Mock private TokenService tokenService;
    @Mock private BusinessRepository businessRepository;
    @Mock private QRCodeRepository qrCodeRepository;
    @Mock private QRCodeStorageService qrCodeStorageService;
    @Mock private OwnerRepository ownerRepository;
    @Mock private JavaMailSender javaMailSender;

    @Test
    void recoveryService_GetTokensRestoreCallMoveAndRemove() {
        RecoveryService rs = new RecoveryService(tokenRepository, queueRepository, queueHistoryRepository, emailService, customerRepository, webSocketBroadcastService, tokenService, businessRepository);

        Token missed = Token.builder().id("tm1").tokenId("t1").queueId("q1").businessId("biz-1")
                .customerId("c1").customerName("Late Larry").displayTokenNumber("GEN-001")
                .customerType(CustomerType.ONLINE).status(TokenStatus.RECOVERY)
                .updatedAt(LocalDateTime.now().minusMinutes(15)).build();
        Token w1 = Token.builder().id("tm2").tokenId("t2").queueId("q1").status(TokenStatus.WAITING).position(1).build();
        Queue q = Queue.builder().id("q1").queueId("q-uuid").businessId("biz-1").ownerId("owner@test.com").name("General").build();

        when(tokenRepository.findByBusinessIdAndStatus("biz-1", TokenStatus.RECOVERY)).thenReturn(List.of(missed));
        List<Map<String, Object>> list = rs.getRecoveryTokens("biz-1", "owner@test.com");
        assertEquals(1, list.size());
        assertEquals("", list.get(0).get("customerPhone"));
        assertTrue(list.get(0).get("missedTime").toString().contains("mins ago"));

        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(missed));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of(missed, w1));

        assertThrows(RuntimeException.class, () -> rs.restoreFromRecovery("t1", "intruder@test.com"));
        rs.restoreFromRecovery("t1", "owner@test.com");
        assertEquals(TokenStatus.WAITING, missed.getStatus());
        assertEquals(1, missed.getPosition());
        assertEquals(2, w1.getPosition());

        when(customerRepository.findById("c1")).thenReturn(Optional.of(Customer.builder().id("c1").email("larry@test.com").build()));
        rs.callRecovery("t1", "owner@test.com");
        verify(emailService).sendRecoveryCallEmail("larry@test.com", "Late Larry", "GEN-001", "General");

        rs.moveToBottom("t1", "owner@test.com");
        assertEquals(TokenStatus.WAITING, missed.getStatus());

        rs.removeAndArchiveFromRecovery("t1", "owner@test.com");
        assertEquals(TokenStatus.CANCELLED, missed.getStatus());
        verify(queueHistoryRepository).save(any(QueueHistory.class));
    }

    @Test
    void qrCodeService_GeneratesRegeneratesTogglesAndValidatesPublic() throws Exception {
        QRCodeService qrs = new QRCodeService(qrCodeRepository, businessRepository, queueRepository, qrCodeStorageService);
        ReflectionTestUtils.setField(qrs, "frontendUrl", "http://localhost:5173");

        Business biz = Business.builder().id("biz-1").ownerId("owner@test.com").businessName("Clinic").businessCategory("CLINIC").status(BusinessStatus.ACTIVE).build();
        Queue q = Queue.builder().id("q1").businessId("biz-1").name("General").status(QueueStatus.ACTIVE).build();

        when(businessRepository.findByOwnerId("owner@test.com")).thenReturn(Optional.of(biz));
        when(qrCodeRepository.findByBusinessIdAndTypeAndStatus("biz-1", QRCodeType.SHOP, QRCodeStatus.ACTIVE)).thenReturn(Optional.empty());
        when(qrCodeStorageService.storeQRCodeImage(any(BufferedImage.class), anyString())).thenReturn("/qr/test.png");
        when(qrCodeRepository.save(any(QRCode.class))).thenAnswer(i -> i.getArgument(0));

        QRCodeResponse shopQr = qrs.generateShopQRCode("owner@test.com");
        assertEquals(QRCodeStatus.ACTIVE, shopQr.getStatus());
        assertTrue(shopQr.getPublicIdentifier().startsWith("SQ-QR-"));

        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(qrCodeRepository.findByQueueIdAndTypeAndStatus("q1", QRCodeType.QUEUE, QRCodeStatus.ACTIVE)).thenReturn(Optional.empty());
        QRCodeResponse queueQr = qrs.generateQueueQRCode("owner@test.com", "q1");
        assertEquals("q1", queueQr.getQueueId());

        QRCode stored = QRCode.builder().qrId("QR-1").publicIdentifier("PUB-1").businessId("biz-1").type(QRCodeType.SHOP).status(QRCodeStatus.INACTIVE).version(1).createdBy("owner@test.com").build();
        when(qrCodeRepository.findByPublicIdentifier("PUB-1")).thenReturn(Optional.of(stored));
        when(businessRepository.findById("biz-1")).thenReturn(Optional.of(biz));
        PublicQRCodeResponse pub = qrs.validatePublicQRCode("PUB-1");
        assertEquals("INACTIVE", pub.getQrStatus());

        when(qrCodeRepository.findByPublicIdentifier("MISSING")).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> qrs.validatePublicQRCode("MISSING"));
    }

    @Test
    void shopOwnerAccessService_ProtectsNullCustomerAndSendsMessage() {
        ShopOwnerAccessService service = new ShopOwnerAccessService(tokenRepository, customerRepository);
        Token walkIn = Token.builder().tokenId("t-walk").customerId(null).build();
        when(tokenRepository.findByTokenId("t-walk")).thenReturn(Optional.of(walkIn));
        assertThrows(RuntimeException.class, () -> service.getCustomerProfileByToken("t-walk"));

        Token online = Token.builder().tokenId("t-on").customerId("c1").build();
        Customer cust = Customer.builder().id("c1").name("Alice").email("a@test.com").isVerified(true).build();
        when(tokenRepository.findByTokenId("t-on")).thenReturn(Optional.of(online));
        when(customerRepository.findById("c1")).thenReturn(Optional.of(cust));

        CustomerProfileDTO dto = service.getCustomerProfileByToken("t-on");
        assertEquals("Alice", dto.getName());
        MessageRequestDTO msg = new MessageRequestDTO();
        msg.setMessage("Your turn is next");
        assertDoesNotThrow(() -> service.sendMessageToCustomer("t-on", msg));
    }

    @Test
    void emailService_EscapesHtmlAndWrapsMailFailure() throws Exception {
        EmailService es = new EmailService(javaMailSender);
        MimeMessage mime = new MimeMessage(Session.getDefaultInstance(new Properties()));
        when(javaMailSender.createMimeMessage()).thenReturn(mime);

        es.sendCallNextEmail("a@test.com", "<img src=x onerror=alert(1)>", "GEN-001", "General");
        ArgumentCaptor<MimeMessage> cap = ArgumentCaptor.forClass(MimeMessage.class);
        verify(javaMailSender).send(cap.capture());
        String html = cap.getValue().getContent().toString();
        assertFalse(html.contains("<img src=x"));

        doThrow(new MailSendException("SMTP down")).when(javaMailSender).send(any(MimeMessage.class));
        assertThrows(RuntimeException.class, () -> es.sendOtpEmail("a@test.com", "123456", "OWNER"));
    }

    @Test
    void localFileStorage_ValidatesImageTypeAndBlocksTraversal() throws Exception {
        LocalFileStorageServiceImpl storage = new LocalFileStorageServiceImpl();
        MockMultipartFile exe = new MockMultipartFile("file", "../evil.exe", "application/octet-stream", new byte[]{1, 2, 3});
        assertThrows(IllegalArgumentException.class, () -> storage.storeFile(exe, "logos"));

        MockMultipartFile svg = new MockMultipartFile("file", "bad.svg", "image/svg+xml", "<svg/>".getBytes());
        assertThrows(IllegalArgumentException.class, () -> storage.storeFile(svg, "logos"));

        MockMultipartFile empty = new MockMultipartFile("file", "logo.png", "image/png", new byte[0]);
        assertThrows(IllegalArgumentException.class, () -> storage.storeFile(empty, "logos"));
    }

    @Test
    void reportAnalyticsAndDashboardServices_AggregateAndCacheProperly() {
        ReportService reportService = new ReportService(queueHistoryRepository);
        QueueHistory h1 = QueueHistory.builder().businessId("biz-1").status("COMPLETED").isWalkIn(false).waitingTimeMinutes(10).joinedTime(LocalDateTime.now()).completionTime(LocalDateTime.now()).build();
        QueueHistory h2 = QueueHistory.builder().businessId("biz-1").status("CANCELLED").isWalkIn(true).waitingTimeMinutes(4).joinedTime(LocalDateTime.now()).completionTime(LocalDateTime.now()).build();
        when(queueHistoryRepository.findByBusinessId("biz-1")).thenReturn(List.of(h1, h2));

        Map<String, Object> daily = reportService.getDailyReport("biz-1");
        assertEquals(1L, daily.get("totalServed"));
        assertEquals(1L, daily.get("totalCancelled"));
        assertEquals(7.0, daily.get("averageWaitMinutes"));

        AnalyticsService analyticsService = new AnalyticsService(queueHistoryRepository);
        AnalyticsDashboardResponse analytics = analyticsService.getAnalyticsDashboard("biz-1", "owner@test.com");
        assertEquals(2L, analytics.getOverview().getTotalCustomersServed());
        assertEquals(50.0, analytics.getOverview().getWalkInPercentage());

        DashboardService ds = new DashboardService(queueRepository, tokenRepository, businessRepository, customerRepository, ownerRepository);
        Business biz = Business.builder().id("biz-1").ownerId("own-1").businessName("Clinic").businessCategory("CLINIC").status(BusinessStatus.ACTIVE).build();
        Queue q = Queue.builder().id("q1").businessId("biz-1").status(QueueStatus.ACTIVE).build();
        when(businessRepository.findAll()).thenReturn(List.of(biz));
        when(queueRepository.findAll()).thenReturn(List.of(q));
        when(ownerRepository.findAllById(anySet())).thenReturn(List.of(Owner.builder().id("own-1").phoneNumber("+1555").build()));

        List<NearbyBusinessDTO> first = ds.getNearbyBusinesses();
        List<NearbyBusinessDTO> second = ds.getNearbyBusinesses();
        assertEquals(1, first.size());
        assertEquals(1, second.size());
        verify(businessRepository, times(1)).findAll();
    }
}
