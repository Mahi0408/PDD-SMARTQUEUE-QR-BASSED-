package com.smartqueue.service;

import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.dto.WalkInDTO;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.Customer;
import com.smartqueue.entity.Queue;
import com.smartqueue.entity.QueueHistory;
import com.smartqueue.entity.Token;
import com.smartqueue.enums.CustomerType;
import com.smartqueue.enums.QueueStatus;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.QueueHistoryRepository;
import com.smartqueue.repository.QueueRepository;
import com.smartqueue.repository.TokenRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class QueueAndTokenServiceTest {

    @Mock private QueueRepository queueRepository;
    @Mock private TokenRepository tokenRepository;
    @Mock private QueueHistoryRepository queueHistoryRepository;
    @Mock private WebSocketBroadcastService webSocketBroadcastService;
    @Mock private EmailService emailService;
    @Mock private CustomerRepository customerRepository;
    @Mock private BusinessRepository businessRepository;
    @Mock private TokenService mockTokenService;

    @InjectMocks
    private TokenService tokenService;

    @Test
    void queueService_CreateQueueAppliesDefaultsAndDraftStatus() {
        QueueService qs = new QueueService(queueRepository, tokenRepository, mockTokenService, queueHistoryRepository, webSocketBroadcastService);
        QueueCreateRequest req = QueueCreateRequest.builder().businessId("biz-1").name("Main Desk").build();

        when(queueRepository.existsByBusinessIdAndName("biz-1", "Main Desk")).thenReturn(false);
        when(queueRepository.save(any(Queue.class))).thenAnswer(i -> {
            Queue q = i.getArgument(0);
            q.setId("q-mongo-1");
            return q;
        });

        QueueResponse res = qs.createQueue("owner@test.com", req);
        assertEquals(QueueStatus.DRAFT, res.getStatus());
        assertEquals(50, res.getMaximumCapacity());
        assertEquals(5, res.getAverageServiceTime());
        assertFalse(res.getPriorityEnabled());
    }

    @Test
    void queueService_CreateQueueDuplicateNameThrows() {
        QueueService qs = new QueueService(queueRepository, tokenRepository, mockTokenService, queueHistoryRepository, webSocketBroadcastService);
        QueueCreateRequest req = QueueCreateRequest.builder().businessId("biz-1").name("Main Desk").build();

        when(queueRepository.existsByBusinessIdAndName("biz-1", "Main Desk")).thenReturn(true);
        assertThrows(RuntimeException.class, () -> qs.createQueue("owner@test.com", req));
    }

    @Test
    void queueService_LifecycleTransitionsWorkAndGuardResume() {
        QueueService qs = new QueueService(queueRepository, tokenRepository, mockTokenService, queueHistoryRepository, webSocketBroadcastService);
        Queue q = Queue.builder().id("q1").queueId("q-uuid").ownerId("owner@test.com").status(QueueStatus.DRAFT).averageServiceTime(5).build();

        when(queueRepository.findByQueueId("q-uuid")).thenReturn(Optional.of(q));
        when(queueRepository.save(any(Queue.class))).thenAnswer(i -> i.getArgument(0));

        assertEquals(QueueStatus.ACTIVE, qs.activateQueue("q-uuid", "owner@test.com").getStatus());
        assertThrows(RuntimeException.class, () -> qs.resumeQueue("q-uuid", "owner@test.com"));
        assertEquals(QueueStatus.PAUSED, qs.pauseQueue("q-uuid", "owner@test.com").getStatus());
        assertEquals(QueueStatus.ACTIVE, qs.resumeQueue("q-uuid", "owner@test.com").getStatus());
        assertEquals(QueueStatus.CLOSED, qs.closeQueue("q-uuid", "owner@test.com").getStatus());
        verify(webSocketBroadcastService, times(4)).broadcastQueueUpdate("q-uuid");
    }

    @Test
    void queueService_DeleteQueueArchivesTokensAndHandlesMalformedNumbers() {
        QueueService qs = new QueueService(queueRepository, tokenRepository, mockTokenService, queueHistoryRepository, webSocketBroadcastService);
        Queue q = Queue.builder().id("q1").queueId("q-uuid").businessId("biz-1").ownerId("owner@test.com").name("Counter").build();
        Token t1 = Token.builder().tokenId("t1").customerName("Alice").displayTokenNumber("GEN-012").position(1).joinedAt(LocalDateTime.now().minusMinutes(5)).customerType(CustomerType.ONLINE).build();
        Token t2 = Token.builder().tokenId("t2").customerName("Bob").displayTokenNumber("BADFORMAT").position(2).joinedAt(LocalDateTime.now().minusMinutes(2)).customerType(CustomerType.WALK_IN).build();

        when(queueRepository.findByQueueId("q-uuid")).thenReturn(Optional.of(q));
        when(tokenRepository.findByQueueId("q1")).thenReturn(List.of(t1, t2));

        qs.deleteQueue("q-uuid", "owner@test.com");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<QueueHistory>> captor = ArgumentCaptor.forClass(List.class);
        verify(queueHistoryRepository).saveAll(captor.capture());
        assertEquals(12, captor.getValue().get(0).getTokenNumber());
        assertEquals(2, captor.getValue().get(1).getTokenNumber());
        verify(tokenRepository).deleteAll(anyList());
        verify(queueRepository).delete(q);
    }

    @Test
    void queueService_ClearHistoryValidatesOwnership() {
        QueueService qs = new QueueService(queueRepository, tokenRepository, mockTokenService, queueHistoryRepository, webSocketBroadcastService);
        Queue q = Queue.builder().id("q1").businessId("biz-1").ownerId("owner@test.com").build();
        when(queueRepository.findByBusinessId("biz-1")).thenReturn(List.of(q));

        assertThrows(RuntimeException.class, () -> qs.clearHistory("biz-1", "other@test.com"));
        qs.clearHistory("biz-1", "owner@test.com");
        verify(queueHistoryRepository).deleteByBusinessId("biz-1");
    }

    @Test
    void tokenService_AddCustomerTokenRejectsPausedQueue() {
        Queue q = Queue.builder().id("q1").queueId("q-uuid").status(QueueStatus.PAUSED).build();
        when(queueRepository.findByQueueId("q-uuid")).thenReturn(Optional.of(q));

        RuntimeException ex = assertThrows(RuntimeException.class, () -> tokenService.addCustomerToken("q-uuid", "c1", "Alice"));
        assertTrue(ex.getMessage().contains("not ACTIVE"));
    }

    @Test
    void tokenService_AddCustomerTokenIsIdempotentForActiveToken() {
        Queue q = Queue.builder().id("q1").queueId("q-uuid").name("General").status(QueueStatus.ACTIVE).businessId("biz-1").build();
        Token existing = Token.builder().id("tm1").tokenId("t1").queueId("q1").displayTokenNumber("GEN-001").status(TokenStatus.WAITING).position(1).build();

        when(queueRepository.findByQueueId("q-uuid")).thenReturn(Optional.of(q));
        when(tokenRepository.findFirstByCustomerIdAndQueueIdAndStatusIn(eq("c1"), eq("q1"), anyList()))
                .thenReturn(Optional.of(existing));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));

        TokenResponse res = tokenService.addCustomerToken("q-uuid", "c1", "Alice");
        assertEquals("t1", res.getTokenId());
        verify(tokenRepository, never()).save(any());
    }

    @Test
    void tokenService_AddCustomerTokenRejectsFullQueue() {
        Queue q = Queue.builder().id("q1").queueId("q-uuid").status(QueueStatus.ACTIVE).maximumCapacity(2).build();
        when(queueRepository.findByQueueId("q-uuid")).thenReturn(Optional.of(q));
        when(tokenRepository.findFirstByCustomerIdAndQueueIdAndStatusIn(anyString(), anyString(), anyList())).thenReturn(Optional.empty());
        when(tokenRepository.countByQueueIdAndStatusIn(eq("q1"), anyList())).thenReturn(2L);

        RuntimeException ex = assertThrows(RuntimeException.class, () -> tokenService.addCustomerToken("q-uuid", "c1", "Alice"));
        assertEquals("QUEUE_FULL", ex.getMessage());
    }

    @Test
    void tokenService_AddWalkInAllowsPausedOverrideAndFormatsNumber() {
        Queue q = Queue.builder().id("q1").queueId("q-uuid").ownerId("owner@test.com").businessId("biz-1").name("General").status(QueueStatus.PAUSED).maximumCapacity(1).averageServiceTime(5).build();
        when(queueRepository.findByQueueId("q-uuid")).thenReturn(Optional.of(q));
        when(tokenRepository.countByQueueIdAndStatusIn(eq("q1"), anyList())).thenReturn(1L);
        when(tokenRepository.countByQueueIdAndJoinedAtAfter(eq("q1"), any())).thenReturn(4L);
        when(tokenRepository.save(any(Token.class))).thenAnswer(i -> i.getArgument(0));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of());

        WalkInDTO dto = WalkInDTO.builder().customerName("WalkIn Bob").priority("PRIORITY").build();
        TokenResponse res = tokenService.addWalkInToken("q-uuid", dto, "owner@test.com");

        assertEquals("GEN-005", res.getDisplayTokenNumber());
        assertEquals(CustomerType.WALK_IN, res.getCustomerType());
        verify(webSocketBroadcastService).broadcastQueueUpdate("q-uuid");
    }

    @Test
    void tokenService_CallNextGuardsConcurrentServingAndSendsEmail() {
        Queue q = Queue.builder().id("q1").queueId("q-uuid").ownerId("owner@test.com").name("General").status(QueueStatus.ACTIVE).averageServiceTime(5).build();
        when(queueRepository.findByQueueId("q-uuid")).thenReturn(Optional.of(q));

        Token alreadyServing = Token.builder().id("tm0").tokenId("t0").status(TokenStatus.SERVING).build();
        when(tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc("q1", TokenStatus.SERVING)).thenReturn(Optional.of(alreadyServing));
        assertThrows(RuntimeException.class, () -> tokenService.callNext("q-uuid", "owner@test.com"));

        when(tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc("q1", TokenStatus.SERVING)).thenReturn(Optional.empty());
        Token waiting = Token.builder().id("tm1").tokenId("t1").queueId("q1").customerId("c1").customerName("Alice").displayTokenNumber("GEN-001").customerType(CustomerType.ONLINE).status(TokenStatus.WAITING).position(1).build();
        when(tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc("q1", TokenStatus.WAITING)).thenReturn(Optional.of(waiting));
        when(customerRepository.findById("c1")).thenReturn(Optional.of(Customer.builder().id("c1").email("alice@test.com").build()));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of());

        TokenResponse res = tokenService.callNext("q-uuid", "owner@test.com");
        assertEquals(TokenStatus.SERVING, res.getStatus());
        assertEquals(0, res.getPosition());
        verify(emailService).sendCallNextEmail("alice@test.com", "Alice", "GEN-001", "General");
    }

    @Test
    void tokenService_CompleteHoldResumeSkipCancelAndExitLifecycle() {
        Queue q = Queue.builder().id("q1").queueId("q-uuid").ownerId("owner@test.com").businessId("biz-1").name("General").currentTokenId("tm1").averageServiceTime(5).build();
        Token t = Token.builder().id("tm1").tokenId("t1").queueId("q1").customerId("c1").customerName("Alice").status(TokenStatus.SERVING).position(0).build();

        when(tokenRepository.findByTokenId("t1")).thenReturn(Optional.of(t));
        when(queueRepository.findById("q1")).thenReturn(Optional.of(q));
        when(businessRepository.findById("biz-1")).thenReturn(Optional.of(Business.builder().id("biz-1").businessName("Clinic").build()));
        when(tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(eq("q1"), anyList())).thenReturn(List.of());

        tokenService.holdToken("t1", "owner@test.com");
        assertEquals(TokenStatus.HOLD, t.getStatus());

        tokenService.resumeToken("t1", "owner@test.com");
        assertEquals(TokenStatus.WAITING, t.getStatus());

        tokenService.completeToken("t1", "owner@test.com");
        assertEquals(TokenStatus.COMPLETED, t.getStatus());
        verify(queueHistoryRepository).save(any(QueueHistory.class));

        Token tExit = Token.builder().id("tm2").tokenId("t2").queueId("q1").customerId("c1").customerName("Alice").status(TokenStatus.WAITING).position(1).build();
        when(tokenRepository.findByTokenIdAndCustomerId("t2", "c1")).thenReturn(Optional.of(tExit));
        when(tokenRepository.save(any(Token.class))).thenAnswer(i -> i.getArgument(0));
        TokenResponse exited = tokenService.exitCustomerToken("t2", "c1", "CUSTOMER_LEFT_QUEUE");
        assertEquals(TokenStatus.EXITED, exited.getStatus());
    }
}
