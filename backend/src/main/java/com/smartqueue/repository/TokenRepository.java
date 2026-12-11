package com.smartqueue.repository;

import com.smartqueue.entity.Token;
import com.smartqueue.enums.TokenStatus;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface TokenRepository extends MongoRepository<Token, String> {
    Optional<Token> findByTokenId(String tokenId);
    List<Token> findByQueueId(String queueId);
    List<Token> findByQueueIdAndStatus(String queueId, TokenStatus status);
    List<Token> findByQueueIdAndStatusInOrderByPositionAsc(String queueId, List<TokenStatus> statuses);
    Optional<Token> findFirstByQueueIdAndStatusOrderByPositionAsc(String queueId, TokenStatus status);
    
    List<Token> findByCustomerId(String customerId);
    List<Token> findByCustomerIdAndStatusIn(String customerId, List<TokenStatus> statuses);
    Optional<Token> findByTokenIdAndCustomerId(String tokenId, String customerId);
    boolean existsByCustomerIdAndQueueIdAndStatusIn(String customerId, String queueId, List<TokenStatus> statuses);
    Optional<Token> findFirstByCustomerIdAndQueueIdAndStatusIn(String customerId, String queueId, List<TokenStatus> statuses);
    
    long countByQueueIdAndStatus(String queueId, TokenStatus status);
    long countByQueueIdAndStatusIn(String queueId, List<TokenStatus> statuses);
    long countByQueueIdAndJoinedAtAfter(String queueId, LocalDateTime startOfDay);
    
    List<Token> findByBusinessIdAndStatus(String businessId, TokenStatus status);
}
