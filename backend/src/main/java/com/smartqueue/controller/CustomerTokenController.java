package com.smartqueue.controller;

import com.smartqueue.dto.QueueDTOs.TokenResponse;
import com.smartqueue.entity.Customer;
import com.smartqueue.enums.TokenStatus;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.TokenRepository;
import com.smartqueue.repository.QueueHistoryRepository;
import com.smartqueue.entity.QueueHistory;
import com.smartqueue.service.TokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/customer/tokens")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerTokenController {

    private final TokenService tokenService;
    private final CustomerRepository customerRepository;
    private final TokenRepository tokenRepository;
    private final QueueHistoryRepository queueHistoryRepository;

    @GetMapping("/active")
    public ResponseEntity<List<TokenResponse>> getMyActiveTokens(Authentication authentication) {
        Customer customer = customerRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
                
        List<TokenResponse> activeTokens = tokenRepository.findByCustomerIdAndStatusIn(
                customer.getId(),
                Arrays.asList(TokenStatus.WAITING, TokenStatus.HOLD, TokenStatus.CALLED, TokenStatus.SERVING, TokenStatus.RECOVERY)
        ).stream().map(tokenService::mapToTokenResponse).collect(Collectors.toList());
        
        return ResponseEntity.ok(activeTokens);
    }

    @GetMapping("/history")
    public ResponseEntity<List<QueueHistory>> getMyHistory(Authentication authentication) {
        Customer customer = customerRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
                
        return ResponseEntity.ok(queueHistoryRepository.findByCustomerId(customer.getId()));
    }

    @GetMapping("/{tokenId}")
    public ResponseEntity<TokenResponse> getTokenDetails(@PathVariable String tokenId, Authentication authentication) {
        Customer customer = customerRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
                
        TokenResponse response = tokenRepository.findByTokenIdAndCustomerId(tokenId, customer.getId())
                .map(tokenService::mapToTokenResponse)
                .orElseThrow(() -> new RuntimeException("Token not found"));
                
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{tokenId}/exit")
    public ResponseEntity<TokenResponse> exitQueue(@PathVariable String tokenId, Authentication authentication) {
        Customer customer = customerRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
                
        TokenResponse response = tokenService.exitCustomerToken(tokenId, customer.getId(), "CUSTOMER_LEFT_QUEUE");
        return ResponseEntity.ok(response);
    }
}
