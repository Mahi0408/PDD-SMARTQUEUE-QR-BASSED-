package com.smartqueue.service;

import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.dto.WalkInDTO;
import com.smartqueue.entity.Queue;
import com.smartqueue.entity.Token;
import com.smartqueue.entity.QueueHistory;
import com.smartqueue.enums.CustomerType;
import com.smartqueue.enums.QueueStatus;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.QueueHistoryRepository;
import com.smartqueue.repository.QueueRepository;
import com.smartqueue.repository.TokenRepository;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.BusinessRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class TokenService {

    private final TokenRepository tokenRepository;
    private final QueueRepository queueRepository;
    private final QueueHistoryRepository queueHistoryRepository;
    private final WebSocketBroadcastService webSocketBroadcastService;
    private final EmailService emailService;
    private final CustomerRepository customerRepository;
    private final BusinessRepository businessRepository;

    @Transactional
    public TokenResponse addWalkInToken(String queueId, WalkInDTO request, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);
        
        if (queue.getStatus() != QueueStatus.ACTIVE && queue.getStatus() != QueueStatus.PAUSED) {
            throw new RuntimeException("Cannot add token. Queue is " + queue.getStatus());
        }

        long currentWaiting = tokenRepository.countByQueueIdAndStatusIn(queue.getId(), Arrays.asList(TokenStatus.WAITING, TokenStatus.HOLD));
        
        // Capacity check for Walk-ins (Can override if needed, but logging it. For now, strict check)
        if (queue.getMaximumCapacity() != null && currentWaiting >= queue.getMaximumCapacity()) {
            log.warn("Queue {} is FULL. Owner {} is bypassing capacity for Walk-In", queue.getId(), ownerId);
            // Allow Walk-In override for owners
        }

        long tokensCreatedToday = tokenRepository.countByQueueIdAndJoinedAtAfter(queue.getId(), LocalDateTime.now().toLocalDate().atStartOfDay());
        int nextTokenNumber = (int) tokensCreatedToday + 1;
        String displayToken = generateDisplayToken(queue.getName(), nextTokenNumber);

        Token token = Token.builder()
                .tokenId(UUID.randomUUID().toString())
                .displayTokenNumber(displayToken)
                .businessId(queue.getBusinessId())
                .queueId(queue.getId())
                .customerName(request.getCustomerName())
                .customerPhone(request.getPhoneNumber())
                .customerType(CustomerType.WALK_IN)
                .status(TokenStatus.WAITING)
                .position((int) currentWaiting + 1)
                .priority(request.getPriority() != null ? request.getPriority() : "NORMAL")
                .joinedAt(LocalDateTime.now())
                .createdBy(ownerId)
                .build();

        token = tokenRepository.save(token);
        recalculatePositions(queue.getId());
        broadcastQueueUpdate(queue.getQueueId());
        return mapToTokenResponse(token);
    }

    @Transactional
    public TokenResponse addCustomerToken(String queueId, String customerId, String customerName) {
        Queue queue = queueRepository.findByQueueId(queueId)
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        
        if (queue.getStatus() != QueueStatus.ACTIVE) {
            throw new RuntimeException("Cannot join queue. Queue is not ACTIVE.");
        }

        // Check if customer is already in this queue (including recovery)
        Optional<Token> existingToken = tokenRepository.findFirstByCustomerIdAndQueueIdAndStatusIn(
            customerId, queue.getId(), Arrays.asList(TokenStatus.WAITING, TokenStatus.HOLD, TokenStatus.CALLED, TokenStatus.SERVING, TokenStatus.RECOVERY)
        );
        if (existingToken.isPresent()) {
            return mapToTokenResponse(existingToken.get());
        }

        long currentWaiting = tokenRepository.countByQueueIdAndStatusIn(queue.getId(), Arrays.asList(TokenStatus.WAITING, TokenStatus.HOLD));
        
        // Capacity check
        if (queue.getMaximumCapacity() != null && currentWaiting >= queue.getMaximumCapacity()) {
            throw new RuntimeException("QUEUE_FULL");
        }

        long tokensCreatedToday = tokenRepository.countByQueueIdAndJoinedAtAfter(queue.getId(), LocalDateTime.now().toLocalDate().atStartOfDay());
        int nextTokenNumber = (int) tokensCreatedToday + 1;
        String displayToken = generateDisplayToken(queue.getName(), nextTokenNumber);

        Token token = Token.builder()
                .tokenId(UUID.randomUUID().toString())
                .displayTokenNumber(displayToken)
                .businessId(queue.getBusinessId())
                .queueId(queue.getId())
                .customerId(customerId)
                .customerName(customerName)
                .customerType(CustomerType.ONLINE)
                .status(TokenStatus.WAITING)
                .position((int) currentWaiting + 1)
                .priority("NORMAL")
                .joinedAt(LocalDateTime.now())
                .createdBy(customerId)
                .build();

        token = tokenRepository.save(token);
        recalculatePositions(queue.getId());
        broadcastQueueUpdate(queue.getQueueId());
        return mapToTokenResponse(token);
    }

    @Transactional
    public TokenResponse callNext(String queueId, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);
        
        if (queue.getStatus() != QueueStatus.ACTIVE) {
            throw new RuntimeException("Cannot call next. Queue is not ACTIVE.");
        }

        // Check if there is already a token SERVING
        Optional<Token> servingToken = tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc(queue.getId(), TokenStatus.SERVING);
        if (servingToken.isPresent()) {
            throw new RuntimeException("Another token is currently SERVING. Complete or hold it first.");
        }

        // Find next WAITING token
        Token nextToken = tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc(queue.getId(), TokenStatus.WAITING)
                .orElseThrow(() -> new RuntimeException("No customers waiting in the queue."));

        nextToken.setStatus(TokenStatus.SERVING);
        nextToken.setCalledAt(LocalDateTime.now());
        nextToken.setServiceStartedAt(LocalDateTime.now());
        nextToken.setPosition(0);
        
        tokenRepository.save(nextToken);
        
        queue.setCurrentTokenId(nextToken.getId());
        queue.setUpdatedAt(LocalDateTime.now());
        queueRepository.save(queue);

        // Send email if it's an online customer
        if (nextToken.getCustomerType() == CustomerType.ONLINE && nextToken.getCustomerId() != null) {
            customerRepository.findById(nextToken.getCustomerId()).ifPresent(customer -> {
                emailService.sendCallNextEmail(customer.getEmail(), nextToken.getCustomerName(), nextToken.getDisplayTokenNumber(), queue.getName());
            });
        }

        recalculatePositions(queue.getId());
        broadcastQueueUpdate(queue.getQueueId());
        return mapToTokenResponse(nextToken);
    }

    @Transactional
    public void completeToken(String tokenId, String ownerId) {
        Token token = getTokenAndValidateOwnership(tokenId, ownerId);
        
        if (token.getStatus() == TokenStatus.COMPLETED || token.getStatus() == TokenStatus.CANCELLED) {
            throw new RuntimeException("Token is already completed or cancelled.");
        }

        token.setStatus(TokenStatus.COMPLETED);
        token.setCompletedAt(LocalDateTime.now());
        tokenRepository.save(token);

        Queue queue = queueRepository.findById(token.getQueueId()).orElseThrow();
        if (token.getId().equals(queue.getCurrentTokenId())) {
            queue.setCurrentTokenId(null);
            queueRepository.save(queue);
        }

        saveToHistory(token, queue, "COMPLETED");
        recalculatePositions(token.getQueueId());
        broadcastQueueUpdate(queue.getQueueId());
    }

    @Transactional
    public void recall(String tokenId, String ownerId) {
        Token token = getTokenAndValidateOwnership(tokenId, ownerId);
        
        if (token.getStatus() == TokenStatus.COMPLETED || token.getStatus() == TokenStatus.CANCELLED) {
            throw new RuntimeException("Cannot call a completed or cancelled token.");
        }
        
        Queue queue = queueRepository.findById(token.getQueueId()).orElseThrow();
        
        if (token.getStatus() == TokenStatus.WAITING || token.getStatus() == TokenStatus.HOLD) {
            // Check if there is already a token SERVING
            Optional<Token> servingToken = tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc(token.getQueueId(), TokenStatus.SERVING);
            if (servingToken.isPresent()) {
                throw new RuntimeException("Another token is currently SERVING. Complete or hold it first.");
            }
            
            token.setStatus(TokenStatus.SERVING);
            token.setCalledAt(LocalDateTime.now());
            token.setServiceStartedAt(LocalDateTime.now());
            token.setPosition(0);
            tokenRepository.save(token);
            
            queue.setCurrentTokenId(token.getId());
            queue.setUpdatedAt(LocalDateTime.now());
            queueRepository.save(queue);
            
            recalculatePositions(token.getQueueId());
        } else {
            token.setRecallCount(token.getRecallCount() == null ? 1 : token.getRecallCount() + 1);
            token.setLastRecallAt(LocalDateTime.now());
            tokenRepository.save(token);
        }

        if (token.getCustomerType() == CustomerType.ONLINE && token.getCustomerId() != null) {
            customerRepository.findById(token.getCustomerId()).ifPresent(customer -> {
                emailService.sendCallNextEmail(customer.getEmail(), token.getCustomerName(), token.getDisplayTokenNumber(), queue.getName());
            });
        }
        
        broadcastQueueUpdate(queue.getQueueId());
    }

    @Transactional
    public void holdToken(String tokenId, String ownerId) {
        Token token = getTokenAndValidateOwnership(tokenId, ownerId);
        if (token.getStatus() == TokenStatus.COMPLETED || token.getStatus() == TokenStatus.CANCELLED) {
            throw new RuntimeException("Cannot hold a completed or cancelled token.");
        }
        
        token.setStatus(TokenStatus.HOLD);
        token.setHoldAt(LocalDateTime.now());
        tokenRepository.save(token);

        Queue queue = queueRepository.findById(token.getQueueId()).orElseThrow();
        if (token.getId().equals(queue.getCurrentTokenId())) {
            queue.setCurrentTokenId(null);
            queueRepository.save(queue);
        }

        recalculatePositions(token.getQueueId());
        broadcastQueueUpdate(queue.getQueueId());
    }

    @Transactional
    public void resumeToken(String tokenId, String ownerId) {
        Token token = getTokenAndValidateOwnership(tokenId, ownerId);
        if (token.getStatus() != TokenStatus.HOLD) {
            throw new RuntimeException("Token must be on HOLD to resume.");
        }
        
        token.setStatus(TokenStatus.WAITING);
        tokenRepository.save(token);

        recalculatePositions(token.getQueueId());
        broadcastQueueUpdate(token.getQueueId());
    }

    @Transactional
    public void skipToken(String tokenId, String ownerId) {
        Token token = getTokenAndValidateOwnership(tokenId, ownerId);
        token.setStatus(TokenStatus.SKIPPED);
        token.setSkippedAt(LocalDateTime.now());
        tokenRepository.save(token);

        Queue queue = queueRepository.findById(token.getQueueId()).orElseThrow();
        if (token.getId().equals(queue.getCurrentTokenId())) {
            queue.setCurrentTokenId(null);
            queueRepository.save(queue);
        }

        saveToHistory(token, queue, "SKIPPED");
        recalculatePositions(token.getQueueId());
        broadcastQueueUpdate(queue.getQueueId());
    }

    @Transactional
    public void cancelToken(String tokenId, String ownerId) {
        Token token = getTokenAndValidateOwnership(tokenId, ownerId);
        token.setStatus(TokenStatus.CANCELLED);
        token.setCancelledAt(LocalDateTime.now());
        tokenRepository.save(token);

        Queue queue = queueRepository.findById(token.getQueueId()).orElseThrow();
        if (token.getId().equals(queue.getCurrentTokenId())) {
            queue.setCurrentTokenId(null);
            queueRepository.save(queue);
        }

        saveToHistory(token, queue, "CANCELLED");
        recalculatePositions(token.getQueueId());
        broadcastQueueUpdate(queue.getQueueId());
    }

    @Transactional
    public void moveToRecovery(String tokenId, String ownerId) {
        Token token = getTokenAndValidateOwnership(tokenId, ownerId);
        token.setStatus(TokenStatus.RECOVERY);
        tokenRepository.save(token);

        Queue queue = queueRepository.findById(token.getQueueId()).orElseThrow();
        if (token.getId().equals(queue.getCurrentTokenId())) {
            queue.setCurrentTokenId(null);
            queueRepository.save(queue);
        }

        recalculatePositions(token.getQueueId());
        broadcastQueueUpdate(queue.getQueueId());
    }

    @Transactional
    public TokenResponse exitCustomerToken(String tokenId, String customerId, String exitReason) {
        Token token = tokenRepository.findByTokenIdAndCustomerId(tokenId, customerId)
                .orElseThrow(() -> new RuntimeException("Token not found or not owned by you."));
                
        if (token.getStatus() == TokenStatus.SERVING) {
            throw new RuntimeException("TOKEN_ALREADY_SERVING");
        }
        if (token.getStatus() == TokenStatus.CALLED) {
            // Depending on business rules, they might not be allowed to exit. But prompt says "if backend permits".
            // We'll allow it for now.
        }
        if (token.getStatus() == TokenStatus.COMPLETED || token.getStatus() == TokenStatus.CANCELLED || token.getStatus() == TokenStatus.EXITED) {
            throw new RuntimeException("INVALID_TOKEN_STATE");
        }

        token.setStatus(TokenStatus.EXITED);
        token.setExitTime(LocalDateTime.now());
        token.setExitReason(exitReason);
        token.setExitType("CUSTOMER_EXIT");
        
        token = tokenRepository.save(token);

        Queue queue = queueRepository.findById(token.getQueueId()).orElseThrow();
        if (token.getId().equals(queue.getCurrentTokenId())) {
            queue.setCurrentTokenId(null);
            queueRepository.save(queue);
        }

        saveToHistory(token, queue, "EXITED");
        recalculatePositions(token.getQueueId());
        broadcastQueueUpdate(queue.getQueueId());
        
        return mapToTokenResponse(token);
    }

    public List<TokenResponse> getActiveTokens(String queueId) {
        return tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(
                queueId, Arrays.asList(TokenStatus.WAITING, TokenStatus.HOLD, TokenStatus.SERVING)
        ).stream().map(this::mapToTokenResponse).collect(Collectors.toList());
    }

    private void recalculatePositions(String queueId) {
        List<Token> waitingTokens = tokenRepository.findByQueueIdAndStatusInOrderByPositionAsc(
                queueId, Arrays.asList(TokenStatus.WAITING)
        );
        Queue queue = queueRepository.findById(queueId).orElseThrow();
        int avgServiceTime = queue.getAverageServiceTime() != null ? queue.getAverageServiceTime() : 5;

        for (int i = 0; i < waitingTokens.size(); i++) {
            Token t = waitingTokens.get(i);
            t.setPosition(i + 1);
            t.setEstimatedWaitingTime((i + 1) * avgServiceTime);
            tokenRepository.save(t);
        }
    }

    private String generateDisplayToken(String queueName, int number) {
        String prefix = queueName.substring(0, Math.min(queueName.length(), 3)).toUpperCase();
        return String.format("%s-%03d", prefix, number);
    }

    private Queue getQueueAndValidateOwnership(String queueId, String ownerId) {
        Queue queue = queueRepository.findByQueueId(queueId)
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        if (!ownerId.equals(queue.getOwnerId())) {
            throw new RuntimeException("Unauthorized: You do not own this queue.");
        }
        return queue;
    }

    private Token getTokenAndValidateOwnership(String tokenId, String ownerId) {
        Token token = tokenRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new RuntimeException("Token not found"));
        Queue queue = queueRepository.findById(token.getQueueId())
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        if (!ownerId.equals(queue.getOwnerId())) {
            throw new RuntimeException("Unauthorized: You do not own this queue.");
        }
        return token;
    }

    private void saveToHistory(Token token, Queue queue, String historyStatus) {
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
                .tokenNumber(token.getPosition() != null ? token.getPosition() : 0) // Placeholder for tokenNumber in history
                .queueId(token.getQueueId())
                .queueName(queue.getName())
                .joinedTime(token.getJoinedAt())
                .completionTime(LocalDateTime.now())
                .status(historyStatus)
                .isWalkIn(token.getCustomerType() == CustomerType.WALK_IN)
                .build();
        queueHistoryRepository.save(history);
    }

    private void broadcastQueueUpdate(String queueId) {
        webSocketBroadcastService.broadcastQueueUpdate(queueId);
    }

    public TokenResponse mapToTokenResponse(Token token) {
        String queueName = null;
        String businessName = null;
        if (token.getQueueId() != null) {
            Queue queue = queueRepository.findById(token.getQueueId()).orElse(null);
            if (queue != null) {
                queueName = queue.getName();
                if (queue.getBusinessId() != null) {
                    com.smartqueue.entity.Business b = businessRepository.findById(queue.getBusinessId()).orElse(null);
                    if (b != null) {
                        businessName = b.getBusinessName();
                    }
                }
            }
        }
        return TokenResponse.builder()
                .id(token.getId())
                .tokenId(token.getTokenId())
                .displayTokenNumber(token.getDisplayTokenNumber())
                .queueId(token.getQueueId())
                .queueName(queueName)
                .businessName(businessName)
                .customerName(token.getCustomerName())
                .customerType(token.getCustomerType())
                .status(token.getStatus())
                .position(token.getPosition())
                .estimatedWaitingTime(token.getEstimatedWaitingTime())
                .joinedAt(token.getJoinedAt())
                .calledAt(token.getCalledAt())
                .serviceStartedAt(token.getServiceStartedAt())
                .build();
    }
}
