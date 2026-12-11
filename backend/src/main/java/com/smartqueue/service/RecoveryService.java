package com.smartqueue.service;

import com.smartqueue.entity.Queue;
import com.smartqueue.entity.QueueHistory;
import com.smartqueue.entity.Token;
import com.smartqueue.enums.CustomerType;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.QueueHistoryRepository;
import com.smartqueue.repository.QueueRepository;
import com.smartqueue.repository.TokenRepository;
import com.smartqueue.repository.BusinessRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class RecoveryService {

    private final TokenRepository tokenRepository;
    private final QueueRepository queueRepository;
    private final QueueHistoryRepository queueHistoryRepository;
    private final EmailService emailService;
    private final CustomerRepository customerRepository;
    private final WebSocketBroadcastService webSocketBroadcastService;
    private final TokenService tokenService;
    private final BusinessRepository businessRepository; // Reusing tokenService for mapping

    public List<Map<String, Object>> getRecoveryTokens(String businessId, String ownerId) {
        List<Token> tokens = tokenRepository.findByBusinessIdAndStatus(businessId, TokenStatus.RECOVERY);
        return tokens.stream().map(token -> {
            String missedTime = "";
            if (token.getUpdatedAt() != null) {
                long mins = ChronoUnit.MINUTES.between(token.getUpdatedAt(), LocalDateTime.now());
                missedTime = mins + " mins ago";
            }
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("recoveryId", token.getTokenId());
            map.put("queueId", token.getQueueId());
            map.put("customerName", token.getCustomerName());
            map.put("customerPhone", token.getCustomerPhone() != null ? token.getCustomerPhone() : "");
            map.put("originalTokenNumber", token.getDisplayTokenNumber());
            map.put("missedTime", missedTime);
            map.put("reason", "Missed turn");
            map.put("status", "PENDING");
            return map;
        }).collect(Collectors.toList());
    }

    public void moveToRecovery(String tokenId, String ownerId) {
        tokenService.moveToRecovery(tokenId, ownerId);
    }

    public void restoreFromRecovery(String tokenId, String ownerId) {
        Token token = tokenRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new RuntimeException("Token not found"));
        Queue queue = queueRepository.findById(token.getQueueId())
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        if (!queue.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Unauthorized");
        }

        // Restore token to top of the queue
        token.setStatus(TokenStatus.WAITING);
        // Force position to 1
        token.setPosition(1);
        tokenRepository.save(token);
        
        // Push other waiting tokens down
        List<Token> waitingTokens = tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(
            token.getQueueId(), List.of(TokenStatus.WAITING)
        );
        int pos = 1;
        for (Token t : waitingTokens) {
            if (!t.getId().equals(token.getId())) {
                pos++;
                t.setPosition(pos);
                tokenRepository.save(t);
            }
        }
        
        webSocketBroadcastService.broadcastQueueUpdate(queue.getQueueId());
    }

    public void callRecovery(String tokenId, String ownerId) {
        Token token = tokenRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new RuntimeException("Token not found"));
        Queue queue = queueRepository.findById(token.getQueueId())
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        if (!queue.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Unauthorized");
        }

        if (token.getCustomerType() == CustomerType.ONLINE && token.getCustomerId() != null) {
            customerRepository.findById(token.getCustomerId()).ifPresent(customer -> {
                emailService.sendRecoveryCallEmail(customer.getEmail(), token.getCustomerName(), token.getDisplayTokenNumber(), queue.getName());
            });
        }
    }

    public void removeAndArchiveFromRecovery(String tokenId, String ownerId) {
        Token token = tokenRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new RuntimeException("Token not found"));
        Queue queue = queueRepository.findById(token.getQueueId())
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        if (!queue.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Unauthorized");
        }

        token.setStatus(TokenStatus.CANCELLED);
        token.setCancelledAt(LocalDateTime.now());
        tokenRepository.save(token);

        String bizName = "Unknown Shop";
        if (queue.getBusinessId() != null) {
            bizName = businessRepository.findById(queue.getBusinessId())
                    .map(b -> b.getBusinessName())
                    .orElse("Unknown Shop");
        }

        QueueHistory history = QueueHistory.builder()
                .businessId(token.getBusinessId() != null ? token.getBusinessId() : queue.getBusinessId())
                .businessName(bizName)
                .customerId(token.getCustomerId())
                .customerName(token.getCustomerName())
                .tokenId(token.getId())
                .tokenNumber(token.getPosition() != null ? token.getPosition() : 0)
                .queueId(token.getQueueId())
                .queueName(queue.getName())
                .joinedTime(token.getJoinedAt())
                .completionTime(LocalDateTime.now())
                .status("CANCELLED_FROM_RECOVERY")
                .isWalkIn(token.getCustomerType() == CustomerType.WALK_IN)
                .isRecovery(true)
                .build();
        queueHistoryRepository.save(history);
        
        webSocketBroadcastService.broadcastQueueUpdate(queue.getQueueId());
    }

    public void moveToBottom(String tokenId, String ownerId) {
        Token token = tokenRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new RuntimeException("Token not found"));
        Queue queue = queueRepository.findById(token.getQueueId())
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        if (!queue.getOwnerId().equals(ownerId)) {
            throw new RuntimeException("Unauthorized");
        }

        long currentWaiting = tokenRepository.countByQueueIdAndStatusIn(queue.getId(), java.util.Arrays.asList(TokenStatus.WAITING, TokenStatus.HOLD));
        
        long tokensCreatedToday = tokenRepository.countByQueueIdAndJoinedAtAfter(queue.getId(), LocalDateTime.now().toLocalDate().atStartOfDay());
        int nextTokenNumber = (int) tokensCreatedToday + 1;
        String prefix = queue.getName().substring(0, Math.min(queue.getName().length(), 3)).toUpperCase();
        String displayToken = String.format("%s-%03d", prefix, nextTokenNumber);

        token.setStatus(TokenStatus.WAITING);
        token.setPosition((int) currentWaiting + 1);
        token.setDisplayTokenNumber(displayToken);
        token.setJoinedAt(LocalDateTime.now());
        
        tokenRepository.save(token);
        
        webSocketBroadcastService.broadcastQueueUpdate(queue.getQueueId());
    }
}
