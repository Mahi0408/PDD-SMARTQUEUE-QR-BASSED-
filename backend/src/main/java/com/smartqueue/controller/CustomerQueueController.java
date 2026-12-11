package com.smartqueue.controller;

import com.smartqueue.dto.QueueDTOs.TokenResponse;
import com.smartqueue.entity.Customer;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.service.TokenService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/customer/queues")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class CustomerQueueController {

    private final TokenService tokenService;
    private final CustomerRepository customerRepository;

    @PostMapping("/{queueId}/join")
    public ResponseEntity<TokenResponse> joinQueue(@PathVariable String queueId, Authentication authentication) {
        Customer customer = customerRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
                
        TokenResponse response = tokenService.addCustomerToken(queueId, customer.getId(), customer.getName());
        return ResponseEntity.ok(response);
    }
}
