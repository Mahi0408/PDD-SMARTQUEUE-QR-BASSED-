package com.smartqueue.service;

import com.smartqueue.dto.QueueDTOs.TokenResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class WebSocketBroadcastService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Broadcasts a signal to clients listening to a specific queue to refresh their data.
     * Used for both Owner Active Queue and Customer Live Queue tracking.
     */
    public void broadcastQueueUpdate(String queueId) {
        log.debug("Broadcasting queue update to /topic/queues/{}", queueId);
        messagingTemplate.convertAndSend("/topic/queues/" + queueId, "UPDATE");
    }

    /**
     * Broadcasts an individual token update (e.g., status changed to CALLED).
     * This topic can be subscribed to by customers waiting for their specific token.
     */
    public void broadcastTokenUpdate(String tokenId, TokenResponse tokenUpdate) {
        log.debug("Broadcasting token update to /topic/tokens/{}", tokenId);
        messagingTemplate.convertAndSend("/topic/tokens/" + tokenId, tokenUpdate);
    }

    /**
     * Broadcasts a global refresh signal for customer dashboards.
     * When shops open/close or queues change status globally.
     */
    public void broadcastShopStatusUpdate() {
        log.debug("Broadcasting shop status update to /topic/shops/status");
        messagingTemplate.convertAndSend("/topic/shops/status", "STATUS_CHANGED");
    }
}
