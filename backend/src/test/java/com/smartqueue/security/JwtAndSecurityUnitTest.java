package com.smartqueue.security;

import com.smartqueue.entity.Business;
import com.smartqueue.entity.Customer;
import com.smartqueue.entity.Owner;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.OwnerRepository;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.security.SignatureException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class JwtAndSecurityUnitTest {

    private JwtUtil jwtUtil;

    @Mock private CustomerRepository customerRepository;
    @Mock private OwnerRepository ownerRepository;
    @Mock private BusinessRepository businessRepository;

    private UserDetailsServiceImpl userDetailsService;
    private OwnershipService ownershipService;

    @BeforeEach
    void setUp() {
        jwtUtil = new JwtUtil();
        ReflectionTestUtils.setField(jwtUtil, "secretKey", "U21hcnRRdWV1ZVN1cGVyU2VjcmV0S2V5MjAyNlNtYXJ0UXVldWVKV1RTZWNyZXRLZXkxMjM0NTY=");
        ReflectionTestUtils.setField(jwtUtil, "jwtExpiration", 86400000L);
        ReflectionTestUtils.setField(jwtUtil, "refreshExpiration", 604800000L);

        userDetailsService = new UserDetailsServiceImpl(customerRepository, ownerRepository);
        ownershipService = new OwnershipService(ownerRepository, businessRepository, customerRepository);
    }

    @Test
    void generateToken_CustomerPrefixAndValidates() {
        UserDetails ud = new User("alice@test.com", "pw", List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        String token = jwtUtil.generateToken(ud);

        assertEquals("CUSTOMER:alice@test.com", jwtUtil.extractUsername(token));
        assertTrue(jwtUtil.isTokenValid(token, ud));
    }

    @Test
    void generateToken_OwnerPrefixAndValidates() {
        UserDetails ud = new User("bob@test.com", "pw", List.of(new SimpleGrantedAuthority("ROLE_BUSINESS_OWNER")));
        String token = jwtUtil.generateToken(ud);

        assertEquals("OWNER:bob@test.com", jwtUtil.extractUsername(token));
        assertTrue(jwtUtil.isTokenValid(token, ud));
    }

    @Test
    void generateRefreshToken_IsValid() {
        UserDetails ud = new User("alice@test.com", "pw", List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        String refresh = jwtUtil.generateRefreshToken(ud);
        assertTrue(jwtUtil.isTokenValid(refresh, ud));
    }

    @Test
    void isTokenValid_ExpiredTokenThrowsExpiredJwtException() {
        ReflectionTestUtils.setField(jwtUtil, "jwtExpiration", -1000L);
        UserDetails ud = new User("alice@test.com", "pw", List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        String expired = jwtUtil.generateToken(ud);

        assertThrows(ExpiredJwtException.class, () -> jwtUtil.isTokenValid(expired, ud));
    }

    @Test
    void extractUsername_TamperedSignatureThrowsSignatureException() {
        UserDetails ud = new User("alice@test.com", "pw", List.of(new SimpleGrantedAuthority("ROLE_CUSTOMER")));
        String token = jwtUtil.generateToken(ud);
        String tampered = token.substring(0, token.length() - 3) + "XYZ";

        assertThrows(SignatureException.class, () -> jwtUtil.extractUsername(tampered));
    }

    @Test
    void loadUserByUsername_CustomerPrefixIsolation() {
        Customer c = Customer.builder().email("shared@test.com").password("hashC").role("ROLE_CUSTOMER").build();
        when(customerRepository.findByEmail("shared@test.com")).thenReturn(Optional.of(c));

        UserDetails loaded = userDetailsService.loadUserByUsername("CUSTOMER:shared@test.com");
        assertEquals("shared@test.com", loaded.getUsername());
        assertTrue(loaded.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_CUSTOMER")));
    }

    @Test
    void loadUserByUsername_OwnerPrefixIsolation() {
        Owner o = Owner.builder().email("shared@test.com").password("hashO").role("ROLE_BUSINESS_OWNER").build();
        when(ownerRepository.findByEmail("shared@test.com")).thenReturn(Optional.of(o));

        UserDetails loaded = userDetailsService.loadUserByUsername("OWNER:shared@test.com");
        assertEquals("shared@test.com", loaded.getUsername());
        assertTrue(loaded.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_BUSINESS_OWNER")));
    }

    @Test
    void loadUserByUsername_MissingThrowsUsernameNotFound() {
        when(customerRepository.findByEmail("nobody@test.com")).thenReturn(Optional.empty());
        assertThrows(UsernameNotFoundException.class, () -> userDetailsService.loadUserByUsername("CUSTOMER:nobody@test.com"));
    }

    @Test
    void ownershipService_VerifyBusinessOwnershipAllowsOwner() {
        Owner owner = Owner.builder().id("own-1").email("owner@test.com").build();
        Business biz = Business.builder().id("biz-1").businessId("SQ-BUS-1").ownerId("own-1").build();

        when(ownerRepository.findByEmail("owner@test.com")).thenReturn(Optional.of(owner));
        when(businessRepository.findById("biz-1")).thenReturn(Optional.of(biz));

        Authentication auth = new UsernamePasswordAuthenticationToken("owner@test.com", "pw");
        assertEquals("biz-1", ownershipService.verifyBusinessOwnership("biz-1", auth).getId());
    }

    @Test
    void ownershipService_VerifyBusinessOwnershipBlocksOtherOwner() {
        Owner owner = Owner.builder().id("own-2").email("other@test.com").build();
        Business biz = Business.builder().id("biz-1").ownerId("own-1").build();

        when(ownerRepository.findByEmail("other@test.com")).thenReturn(Optional.of(owner));
        when(businessRepository.findById("biz-1")).thenReturn(Optional.of(biz));

        Authentication auth = new UsernamePasswordAuthenticationToken("other@test.com", "pw");
        assertThrows(AccessDeniedException.class, () -> ownershipService.verifyBusinessOwnership("biz-1", auth));
    }

    @Test
    void ownershipService_VerifyCustomerIdentityBlocksIdor() {
        Customer cust = Customer.builder().id("cust-1").email("alice@test.com").build();
        when(customerRepository.findByEmail("alice@test.com")).thenReturn(Optional.of(cust));

        Authentication auth = new UsernamePasswordAuthenticationToken("alice@test.com", "pw");
        ownershipService.verifyCustomerIdentity("cust-1", auth);
        ownershipService.verifyCustomerIdentity("me", auth);
        assertThrows(AccessDeniedException.class, () -> ownershipService.verifyCustomerIdentity("cust-2", auth));
    }
}
