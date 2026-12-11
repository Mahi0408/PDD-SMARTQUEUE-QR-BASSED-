package com.smartqueue.service;

import com.smartqueue.dto.CustomerProfileDTO;
import com.smartqueue.entity.Customer;
import com.smartqueue.repository.CustomerRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class CustomerProfileService {

    private final CustomerRepository customerRepository;

    public CustomerProfileDTO getCustomerProfile(String customerId) {
        Customer customer = customerRepository.findById(customerId)
                .or(() -> customerRepository.findByEmail(customerId))
                .orElseThrow(() -> new RuntimeException("Customer not found"));

        String username = customer.getUsername();
        if (username == null || username.isBlank()) {
            username = customer.getEmail() != null ? customer.getEmail().split("@")[0] : "";
        }

        return CustomerProfileDTO.builder()
                .name(customer.getName() != null ? customer.getName() : username)
                .username(username)
                .email(customer.getEmail())
                .phoneNumber(customer.getPhoneNumber() != null ? customer.getPhoneNumber() : "")
                .gender(customer.getGender() != null ? customer.getGender() : "MALE")
                .age(customer.getAge() != null ? customer.getAge() : 0)
                .accessibilityNeeds(customer.getAccessibilityNeeds() != null ? customer.getAccessibilityNeeds() : "No")
                .build();
    }

    public void updateCustomerProfile(String customerId, CustomerProfileDTO dto) {
        Customer customer = customerRepository.findById(customerId)
                .or(() -> customerRepository.findByEmail(customerId))
                .orElseThrow(() -> new RuntimeException("Customer not found"));

        if (dto.getName() != null) customer.setName(dto.getName());
        if (dto.getUsername() != null) customer.setUsername(dto.getUsername());
        if (dto.getPhoneNumber() != null) customer.setPhoneNumber(dto.getPhoneNumber());
        if (dto.getGender() != null) customer.setGender(dto.getGender());
        if (dto.getAge() != null) customer.setAge(dto.getAge());
        if (dto.getAccessibilityNeeds() != null) customer.setAccessibilityNeeds(dto.getAccessibilityNeeds());

        customerRepository.save(customer);
    }
}
