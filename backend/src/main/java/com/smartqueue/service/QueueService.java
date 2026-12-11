package com.smartqueue.service;

import com.smartqueue.dto.QueueDTOs.*;
import com.smartqueue.entity.Queue;
import com.smartqueue.entity.QueueHistory;
import com.smartqueue.entity.Token;
import com.smartqueue.enums.QueueStatus;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.QueueHistoryRepository;
import com.smartqueue.repository.QueueRepository;
import com.smartqueue.repository.TokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class QueueService {

    private final QueueRepository queueRepository;
    private final TokenRepository tokenRepository;
    private final TokenService tokenService;
    private final QueueHistoryRepository queueHistoryRepository;
    private final WebSocketBroadcastService webSocketBroadcastService;

    public QueueResponse createQueue(String ownerId, QueueCreateRequest request) {
        if (queueRepository.existsByBusinessIdAndName(request.getBusinessId(), request.getName())) {
            throw new RuntimeException("A queue with this name already exists for your business.");
        }

        Queue queue = Queue.builder()
                .queueId(UUID.randomUUID().toString())
                .businessId(request.getBusinessId())
                .ownerId(ownerId)
                .name(request.getName())
                .description(request.getDescription())
                .status(QueueStatus.DRAFT) // Starts as draft until activated
                .maximumCapacity(request.getMaximumCapacity() != null ? request.getMaximumCapacity() : 50)
                .averageServiceTime(request.getAverageServiceTime() != null ? request.getAverageServiceTime() : 5)
                .startTime(request.getStartTime())
                .endTime(request.getEndTime())
                .priorityEnabled(request.getPriorityEnabled() != null ? request.getPriorityEnabled() : false)
                .instructions(request.getInstructions())
                .build();

        return mapToQueueResponse(queueRepository.save(queue));
    }

    public List<QueueResponse> getOwnerQueues(String ownerId, String businessId) {
        List<Queue> queues = queueRepository.findByBusinessId(businessId);
        return queues.stream()
                .filter(q -> q.getOwnerId().equals(ownerId))
                .map(this::mapToQueueResponse)
                .collect(Collectors.toList());
    }

    public QueueResponse updateQueue(String queueId, String ownerId, QueueUpdateRequest request) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);

        queue.setName(request.getName());
        queue.setDescription(request.getDescription());
        queue.setMaximumCapacity(request.getMaximumCapacity());
        queue.setAverageServiceTime(request.getAverageServiceTime());
        queue.setStartTime(request.getStartTime());
        queue.setEndTime(request.getEndTime());
        queue.setPriorityEnabled(request.getPriorityEnabled());
        queue.setInstructions(request.getInstructions());
        queue.setUpdatedAt(LocalDateTime.now());

        return mapToQueueResponse(queueRepository.save(queue));
    }

    public QueueResponse activateQueue(String queueId, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);
        queue.setStatus(QueueStatus.ACTIVE);
        queue.setUpdatedAt(LocalDateTime.now());
        Queue saved = queueRepository.save(queue);
        broadcastQueueUpdate(queueId);
        return mapToQueueResponse(saved);
    }

    public QueueResponse pauseQueue(String queueId, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);
        queue.setStatus(QueueStatus.PAUSED);
        queue.setUpdatedAt(LocalDateTime.now());
        Queue saved = queueRepository.save(queue);
        broadcastQueueUpdate(queueId);
        return mapToQueueResponse(saved);
    }

    public QueueResponse resumeQueue(String queueId, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);
        if (queue.getStatus() != QueueStatus.PAUSED) {
            throw new RuntimeException("Queue is not paused.");
        }
        queue.setStatus(QueueStatus.ACTIVE);
        queue.setUpdatedAt(LocalDateTime.now());
        Queue saved = queueRepository.save(queue);
        broadcastQueueUpdate(queueId);
        return mapToQueueResponse(saved);
    }

    public QueueResponse closeQueue(String queueId, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);
        
        long waiting = tokenRepository.countByQueueIdAndStatusIn(queue.getId(), Arrays.asList(TokenStatus.WAITING, TokenStatus.HOLD));
        if (waiting > 0) {
            log.warn("Closing queue {} with {} waiting customers.", queueId, waiting);
            // We allow closing it, but normally owner should be warned first (done in frontend)
        }

        queue.setStatus(QueueStatus.CLOSED);
        queue.setUpdatedAt(LocalDateTime.now());
        queue.setCurrentTokenId(null);
        Queue saved = queueRepository.save(queue);
        broadcastQueueUpdate(queueId);
        return mapToQueueResponse(saved);
    }

    @org.springframework.transaction.annotation.Transactional
    public void deleteQueue(String queueId, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);

        // Tokens store queueId as the queue's MongoDB ID (queue.getId())
        List<Token> tokens = tokenRepository.findByQueueId(queue.getId());
        List<QueueHistory> historyEntries = tokens.stream().map(t -> {
            long waitMins = 0;
            if (t.getJoinedAt() != null) {
                waitMins = java.time.Duration.between(t.getJoinedAt(), java.time.LocalDateTime.now()).toMinutes();
            }
            // Parse token number from displayTokenNumber (e.g. "GEN-001" -> 1) or use position
            int tokenNum = t.getPosition() != null ? t.getPosition() : 0;
            try {
                if (t.getDisplayTokenNumber() != null && t.getDisplayTokenNumber().contains("-")) {
                    tokenNum = Integer.parseInt(t.getDisplayTokenNumber().split("-")[1]);
                }
            } catch (NumberFormatException ignored) {}
            return QueueHistory.builder()
                    .businessId(queue.getBusinessId())
                    .customerName(t.getCustomerName())
                    .tokenId(t.getTokenId())
                    .tokenNumber(tokenNum)
                    .queueId(queue.getId())
                    .queueName(queue.getName())
                    .joinedTime(t.getJoinedAt())
                    .completionTime(java.time.LocalDateTime.now())
                    .waitingTimeMinutes(waitMins)
                    .status("QUEUE_DELETED")
                    .isWalkIn(t.getCustomerType() != null && t.getCustomerType().name().equals("WALK_IN"))
                    .isRecovery(false)
                    .build();
        }).collect(Collectors.toList());

        if (!historyEntries.isEmpty()) {
            queueHistoryRepository.saveAll(historyEntries);
        }

        tokenRepository.deleteAll(tokens);
        queueRepository.delete(queue);
        broadcastQueueUpdate(queueId);
    }

    public void clearHistory(String businessId, String ownerId) {
        // Verify owner has a business with this ID
        List<Queue> ownerQueues = queueRepository.findByBusinessId(businessId);
        boolean ownsThisBusiness = ownerQueues.stream().anyMatch(q -> q.getOwnerId().equals(ownerId));
        if (!ownsThisBusiness && !ownerQueues.isEmpty()) {
            throw new RuntimeException("Unauthorized");
        }
        queueHistoryRepository.deleteByBusinessId(businessId);
    }

    public List<QueueHistory> getQueueHistory(String businessId, String ownerId) {
        List<Queue> ownerQueues = queueRepository.findByBusinessId(businessId);
        boolean ownsThisBusiness = ownerQueues.stream().anyMatch(q -> q.getOwnerId().equals(ownerId));
        if (!ownsThisBusiness && !ownerQueues.isEmpty()) {
            throw new RuntimeException("Unauthorized");
        }
        return queueHistoryRepository.findByBusinessId(businessId);
    }

    public ActiveQueueResponse getActiveQueueDetails(String queueId, String ownerId) {
        Queue queue = getQueueAndValidateOwnership(queueId, ownerId);
        
        List<TokenResponse> activeTokens = tokenService.getActiveTokens(queue.getId());
        
        TokenResponse currentServing = null;
        if (queue.getCurrentTokenId() != null) {
            Token servingToken = tokenRepository.findById(queue.getCurrentTokenId()).orElse(null);
            if (servingToken != null && servingToken.getStatus() == TokenStatus.SERVING) {
                currentServing = tokenService.mapToTokenResponse(servingToken);
            }
        }

        long waitingCount = activeTokens.stream().filter(t -> t.getStatus() == TokenStatus.WAITING).count();

        return ActiveQueueResponse.builder()
                .queueId(queue.getId())
                .queueName(queue.getName())
                .status(queue.getStatus())
                .customersWaiting((int) waitingCount)
                .estimatedWaitingTime((int) waitingCount * (queue.getAverageServiceTime() != null ? queue.getAverageServiceTime() : 5))
                .currentServingToken(currentServing)
                .customers(activeTokens)
                .build();
    }

    private Queue getQueueAndValidateOwnership(String queueId, String ownerId) {
        Queue queue = queueRepository.findByQueueId(queueId)
                .orElseThrow(() -> new RuntimeException("Queue not found"));
        if (!ownerId.equals(queue.getOwnerId())) {
            throw new RuntimeException("Unauthorized: You do not own this queue.");
        }
        return queue;
    }

    private QueueResponse mapToQueueResponse(Queue queue) {
        long waiting = tokenRepository.countByQueueIdAndStatus(queue.getId(), TokenStatus.WAITING);
        return QueueResponse.builder()
                .id(queue.getId())
                .queueId(queue.getQueueId())
                .businessId(queue.getBusinessId())
                .name(queue.getName())
                .description(queue.getDescription())
                .status(queue.getStatus())
                .maximumCapacity(queue.getMaximumCapacity())
                .averageServiceTime(queue.getAverageServiceTime())
                .startTime(queue.getStartTime())
                .endTime(queue.getEndTime())
                .priorityEnabled(queue.getPriorityEnabled())
                .instructions(queue.getInstructions())
                .createdAt(queue.getCreatedAt())
                .updatedAt(queue.getUpdatedAt())
                .customersWaiting((int) waiting)
                .estimatedWaitingTime((int) waiting * (queue.getAverageServiceTime() != null ? queue.getAverageServiceTime() : 5))
                .currentTokenId(queue.getCurrentTokenId())
                .build();
    }
    
    private void broadcastQueueUpdate(String queueId) {
        webSocketBroadcastService.broadcastQueueUpdate(queueId);
        // We also broadcast shop status when a queue state changes, since it affects open queue counts
        webSocketBroadcastService.broadcastShopStatusUpdate();
    }
}
