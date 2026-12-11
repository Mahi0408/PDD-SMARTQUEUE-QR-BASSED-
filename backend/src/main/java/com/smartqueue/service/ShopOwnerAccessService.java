package com.smartqueue.service;

import com.smartqueue.dto.ShopOwnerAccessDTOs.CustomerProfileDTO;
import com.smartqueue.dto.ShopOwnerAccessDTOs.MessageRequestDTO;
import com.smartqueue.entity.Customer;
import com.smartqueue.entity.Token;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.TokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
@SuppressWarnings("null")
public class ShopOwnerAccessService {

    private final TokenRepository tokenRepository;
    private final CustomerRepository customerRepository;

    public CustomerProfileDTO getCustomerProfileByToken(String tokenId) {
        Token token = tokenRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new RuntimeException("Token not found"));

        if (token.getCustomerId() == null) {
            throw new RuntimeException("Customer not found for this token");
        }

        Customer customer = customerRepository.findById(token.getCustomerId())
                .orElseThrow(() -> new RuntimeException("Customer not found for this token"));

        return CustomerProfileDTO.builder()
                .id(customer.getId())
                .name(customer.getName())
                .username(customer.getUsername())
                .email(customer.getEmail())
                .gender(customer.getGender())
                .age(customer.getAge())
                .phoneNumber(customer.getPhoneNumber())
                .accessibilityNeeds(customer.getAccessibilityNeeds())
                .isVerified(customer.isVerified())
                .build();
    }

    public void sendMessageToCustomer(String tokenId, MessageRequestDTO request) {
        Token token = tokenRepository.findByTokenId(tokenId)
                .orElseThrow(() -> new RuntimeException("Token not found"));
        
        Customer customer = customerRepository.findById(token.getCustomerId())
                .orElseThrow(() -> new RuntimeException("Customer not found for this token"));

        // Simulate sending a text message/notification
        log.info("Sending message to Customer: {} (Email: {}, Phone: {})", 
                 customer.getName(), customer.getEmail(), customer.getPhoneNumber());
        log.info("Message Content: {}", request.getMessage());
        
        // In a real application, you would integrate SMS API (e.g. Twilio) 
        // or an Email/Push Notification service here.
    }
}
