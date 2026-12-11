package com.smartqueue.security;

import com.smartqueue.entity.Business;
import com.smartqueue.entity.Customer;
import com.smartqueue.entity.Owner;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.OwnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.util.Objects;

/**
 * Verifies resource ownership for authenticated Owners and Customers to prevent IDOR access.
 */
@Component
@RequiredArgsConstructor
@SuppressWarnings("null")
public class OwnershipService {

    private final OwnerRepository ownerRepository;
    private final BusinessRepository businessRepository;
    private final CustomerRepository customerRepository;

    public Owner requireAuthenticatedOwner(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new AccessDeniedException("Authentication required.");
        }
        String email = authentication.getName();
        if (email.startsWith("OWNER:")) {
            email = email.substring(6);
        }
        final String lookup = email;
        return ownerRepository.findByEmail(lookup)
                .or(() -> ownerRepository.findById(Objects.requireNonNull(lookup)))
                .orElseThrow(() -> new AccessDeniedException("Authenticated owner not found."));
    }

    public Business verifyBusinessOwnership(String businessId, Authentication authentication) {
        Owner owner = requireAuthenticatedOwner(authentication);
        Business business = businessRepository.findById(Objects.requireNonNull(businessId))
                .or(() -> businessRepository.findByBusinessId(businessId))
                .orElseThrow(() -> new RuntimeException("Business not found"));

        String bizOwner = business.getOwnerId();
        boolean isOwner = bizOwner != null && (bizOwner.equals(owner.getId()) || bizOwner.equals(owner.getEmail()));
        if (!isOwner) {
            throw new AccessDeniedException("Access denied. You do not own this business.");
        }
        return business;
    }

    public void verifyOwnerIdentity(String targetOwnerId, Authentication authentication) {
        Owner owner = requireAuthenticatedOwner(authentication);
        if (targetOwnerId == null || (!targetOwnerId.equals(owner.getId()) && !targetOwnerId.equals(owner.getEmail()))) {
            throw new AccessDeniedException("Access denied. You cannot access another owner's resources.");
        }
    }

    public Customer requireAuthenticatedCustomer(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new AccessDeniedException("Authentication required.");
        }
        String email = authentication.getName();
        if (email.startsWith("CUSTOMER:")) {
            email = email.substring(9);
        }
        final String lookup = email;
        return customerRepository.findByEmail(lookup)
                .or(() -> customerRepository.findById(Objects.requireNonNull(lookup)))
                .orElseThrow(() -> new AccessDeniedException("Authenticated customer not found."));
    }

    public void verifyCustomerIdentity(String targetCustomerId, Authentication authentication) {
        Customer customer = requireAuthenticatedCustomer(authentication);
        if (targetCustomerId != null && !targetCustomerId.isBlank() && !"me".equals(targetCustomerId)) {
            boolean matches = targetCustomerId.equals(customer.getId()) || targetCustomerId.equals(customer.getEmail());
            if (!matches) {
                throw new AccessDeniedException("Access denied. You cannot access another customer's profile.");
            }
        }
    }
}
