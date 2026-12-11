package com.smartqueue.service;

import com.smartqueue.dto.BusinessRegistrationRequest;
import com.smartqueue.dto.BusinessResponse;
import com.smartqueue.dto.BusinessStatusRequest;
import com.smartqueue.dto.BusinessUpdateRequest;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.BusinessAddress;
import com.smartqueue.entity.BusinessStatus;
import com.smartqueue.repository.BusinessRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
public class BusinessServiceTest {

    @Mock
    private BusinessRepository businessRepository;

    @Mock
    private GeocodingService geocodingService;

    @Mock
    private WebSocketBroadcastService webSocketBroadcastService;

    @InjectMocks
    private BusinessService businessService;

    @Test
    void testRegisterBusiness_Success() {
        String ownerId = "owner123";
        BusinessRegistrationRequest request = new BusinessRegistrationRequest();
        request.setBusinessName("Test Shop");
        request.setBusinessCategory("Retail Shop");

        when(businessRepository.existsByOwnerId(ownerId)).thenReturn(false);
        when(businessRepository.save(any(Business.class))).thenAnswer(i -> {
            Business b = i.getArgument(0);
            b.setId("biz123");
            return b;
        });

        BusinessResponse response = businessService.registerBusiness(ownerId, request);

        assertNotNull(response);
        assertEquals("Test Shop", response.getBusinessName());
        assertEquals("Retail Shop", response.getBusinessCategory());
        assertNotNull(response.getBusinessId());
        assertTrue(response.getBusinessId().startsWith("SQ-BUS-"));
        assertEquals(BusinessStatus.ACTIVE, response.getStatus());
    }

    @Test
    void testRegisterBusiness_WithAddressResolvesGeocoding() {
        String ownerId = "owner123";
        BusinessRegistrationRequest request = new BusinessRegistrationRequest();
        request.setBusinessName("Geo Shop");
        request.setBusinessCategory("Clinic");
        request.setAddress(BusinessAddress.builder()
                .doorNumber("10").street("Main St").area("Downtown")
                .city("Austin").state("TX").country("USA").build());

        when(businessRepository.existsByOwnerId(ownerId)).thenReturn(false);
        when(geocodingService.getCoordinates(anyString())).thenReturn(new double[]{30.2672, -97.7431});
        when(businessRepository.save(any(Business.class))).thenAnswer(i -> i.getArgument(0));

        BusinessResponse response = businessService.registerBusiness(ownerId, request);

        assertNotNull(response.getLocation());
        assertEquals(30.2672, response.getLocation().getLatitude());
        assertEquals(-97.7431, response.getLocation().getLongitude());
    }

    @Test
    void testRegisterBusiness_Duplicate() {
        String ownerId = "owner123";
        BusinessRegistrationRequest request = new BusinessRegistrationRequest();

        when(businessRepository.existsByOwnerId(ownerId)).thenReturn(true);

        assertThrows(RuntimeException.class, () -> businessService.registerBusiness(ownerId, request));
        verify(businessRepository, never()).save(any(Business.class));
    }

    @Test
    void testGetMyBusiness_Success() {
        String ownerId = "owner123";
        Business business = Business.builder().ownerId(ownerId).businessName("My Shop").build();

        when(businessRepository.findByOwnerId(ownerId)).thenReturn(Optional.of(business));

        BusinessResponse response = businessService.getMyBusiness(ownerId);
        assertNotNull(response);
        assertEquals("My Shop", response.getBusinessName());
    }

    @Test
    void testGetMyBusiness_NotFoundThrows() {
        when(businessRepository.findByOwnerId("missing")).thenReturn(Optional.empty());
        assertThrows(RuntimeException.class, () -> businessService.getMyBusiness("missing"));
    }

    @Test
    void testUpdateBusiness_Success() {
        Business existing = Business.builder().id("b1").ownerId("owner123").businessName("Old Name").build();
        BusinessUpdateRequest update = new BusinessUpdateRequest();
        update.setBusinessName("New Name");
        update.setMaximumQueueCapacity(100);
        update.setDefaultServiceTime(12);

        when(businessRepository.findByOwnerId("owner123")).thenReturn(Optional.of(existing));
        when(businessRepository.save(any(Business.class))).thenAnswer(i -> i.getArgument(0));

        BusinessResponse res = businessService.updateBusiness("owner123", update);
        assertEquals("New Name", res.getBusinessName());
        assertEquals(100, res.getMaximumQueueCapacity());
        assertEquals(12, res.getDefaultServiceTime());
    }

    @Test
    void testUpdateBusinessStatus_BroadcastsWebSocket() {
        Business existing = Business.builder().id("b1").ownerId("owner123").status(BusinessStatus.ACTIVE).build();
        BusinessStatusRequest req = new BusinessStatusRequest();
        req.setStatus(BusinessStatus.CLOSED);

        when(businessRepository.findByOwnerId("owner123")).thenReturn(Optional.of(existing));
        when(businessRepository.save(any(Business.class))).thenAnswer(i -> i.getArgument(0));

        BusinessResponse res = businessService.updateBusinessStatus("owner123", req);
        assertEquals(BusinessStatus.CLOSED, res.getStatus());
        verify(webSocketBroadcastService).broadcastShopStatusUpdate();
    }
}
