package com.smartqueue.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestTemplate;

import java.util.Collections;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SuppressWarnings({"unchecked", "rawtypes", "null"})
public class GeocodingServiceTest {

    @Test
    public void testGetCoordinates_Success() {
        RestTemplate mockRestTemplate = mock(RestTemplate.class);
        List<Map<String, Object>> payload = List.of(Map.of("lat", "37.4220", "lon", "-122.0841"));
        when(mockRestTemplate.exchange(anyString(), eq(HttpMethod.GET), any(HttpEntity.class), eq(List.class), anyString()))
                .thenReturn(ResponseEntity.ok(payload));

        GeocodingService geocodingService = new GeocodingService(mockRestTemplate);
        double[] coords = geocodingService.getCoordinates("1600 Amphitheatre Parkway, Mountain View, CA");

        assertNotNull(coords);
        assertEquals(2, coords.length);
        assertEquals(37.4220, coords[0], 0.0001);
        assertEquals(-122.0841, coords[1], 0.0001);
    }

    @Test
    public void testGetCoordinates_EmptyResponseThrows() {
        RestTemplate mockRestTemplate = mock(RestTemplate.class);
        when(mockRestTemplate.exchange(anyString(), eq(HttpMethod.GET), any(HttpEntity.class), eq(List.class), anyString()))
                .thenReturn(ResponseEntity.ok(Collections.emptyList()));

        GeocodingService geocodingService = new GeocodingService(mockRestTemplate);
        assertThrows(RuntimeException.class, () -> geocodingService.getCoordinates("Invalid Unknown Address"));
    }

    @Test
    public void testDefaultConstructorHasAutowiredForSpringDI() throws Exception {
        assertTrue(GeocodingService.class.getDeclaredConstructor().isAnnotationPresent(Autowired.class));
    }
}
