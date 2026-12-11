package com.smartqueue.security;

import com.smartqueue.entity.Customer;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.entity.Owner;
import com.smartqueue.repository.OwnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {

    private final CustomerRepository customerRepository;
    private final OwnerRepository ownerRepository;

    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        if (username.startsWith("CUSTOMER:")) {
            String email = username.substring(9);
            Optional<Customer> customerOpt = customerRepository.findByEmail(email);
            if (customerOpt.isPresent()) {
                Customer customer = customerOpt.get();
                List<GrantedAuthority> authorities = new ArrayList<>();
                authorities.add(new SimpleGrantedAuthority("ROLE_CUSTOMER"));
                if (customer.getRole() != null && !customer.getRole().isBlank()) {
                    authorities.add(new SimpleGrantedAuthority(customer.getRole()));
                    if (!customer.getRole().startsWith("ROLE_")) {
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + customer.getRole()));
                    }
                }
                return new org.springframework.security.core.userdetails.User(
                        customer.getEmail(),
                        customer.getPassword(),
                        authorities
                );
            }
            throw new UsernameNotFoundException("Customer not found with email: " + email);
        }

        if (username.startsWith("OWNER:")) {
            String email = username.substring(6);
            Optional<Owner> ownerOpt = ownerRepository.findByEmail(email);
            if (ownerOpt.isPresent()) {
                Owner owner = ownerOpt.get();
                List<GrantedAuthority> authorities = new ArrayList<>();
                authorities.add(new SimpleGrantedAuthority("ROLE_BUSINESS_OWNER"));
                authorities.add(new SimpleGrantedAuthority("ROLE_OWNER"));
                if (owner.getRole() != null && !owner.getRole().isBlank()) {
                    authorities.add(new SimpleGrantedAuthority(owner.getRole()));
                    if (!owner.getRole().startsWith("ROLE_")) {
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + owner.getRole()));
                    }
                }
                return new org.springframework.security.core.userdetails.User(
                        owner.getEmail(),
                        owner.getPassword(),
                        authorities
                );
            }
            throw new UsernameNotFoundException("Owner not found with email: " + email);
        }

        // Fallback for JWT filter which might just send the email without prefix
        Optional<Customer> customerOpt = customerRepository.findByEmail(username);
        if (customerOpt.isPresent()) {
            Customer customer = customerOpt.get();
            List<GrantedAuthority> authorities = new ArrayList<>();
            authorities.add(new SimpleGrantedAuthority("ROLE_CUSTOMER"));
            if (customer.getRole() != null && !customer.getRole().isBlank()) {
                authorities.add(new SimpleGrantedAuthority(customer.getRole()));
                if (!customer.getRole().startsWith("ROLE_")) {
                    authorities.add(new SimpleGrantedAuthority("ROLE_" + customer.getRole()));
                }
            }
            return new org.springframework.security.core.userdetails.User(
                    customer.getEmail(),
                    customer.getPassword(),
                    authorities
            );
        }

        Optional<Owner> ownerOpt = ownerRepository.findByEmail(username);
        if (ownerOpt.isPresent()) {
            Owner owner = ownerOpt.get();
            List<GrantedAuthority> authorities = new ArrayList<>();
            authorities.add(new SimpleGrantedAuthority("ROLE_BUSINESS_OWNER"));
            authorities.add(new SimpleGrantedAuthority("ROLE_OWNER"));
            if (owner.getRole() != null && !owner.getRole().isBlank()) {
                authorities.add(new SimpleGrantedAuthority(owner.getRole()));
                if (!owner.getRole().startsWith("ROLE_")) {
                    authorities.add(new SimpleGrantedAuthority("ROLE_" + owner.getRole()));
                }
            }
            return new org.springframework.security.core.userdetails.User(
                    owner.getEmail(),
                    owner.getPassword(),
                    authorities
            );
        }

        throw new UsernameNotFoundException("User not found with email: " + username);
    }
}
