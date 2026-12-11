package com.smartqueue.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
@SuppressWarnings({"unchecked", "null", "rawtypes"})
public class GeocodingService {

    private static final Logger logger = LoggerFactory.getLogger(GeocodingService.class);
    private final RestTemplate restTemplate;

    @Autowired
    public GeocodingService() {
        this(new RestTemplate());
    }

    public GeocodingService(RestTemplate restTemplate) {
        this.restTemplate = restTemplate;
    }

    public double[] getCoordinates(String address) {
        String url = "https://nominatim.openstreetmap.org/search?q={address}&format=json&limit=1";
        
        HttpHeaders headers = new HttpHeaders();
        headers.set("User-Agent", "SmartQueue-Backend-App/1.0 (contact@smartqueue.com)");
        HttpEntity<String> entity = new HttpEntity<>(headers);

        try {
            ResponseEntity<List> response = restTemplate.exchange(url, HttpMethod.GET, entity, List.class, address);
            List<?> body = response.getBody();
            if (response.getStatusCode().is2xxSuccessful() && body != null && !body.isEmpty()) {
                Map<String, Object> location = (Map<String, Object>) body.get(0);
                if (location != null && location.get("lat") != null && location.get("lon") != null) {
                    double lat = Double.parseDouble(location.get("lat").toString());
                    double lon = Double.parseDouble(location.get("lon").toString());
                    return new double[]{lat, lon};
                }
            }
        } catch (Exception e) {
            logger.error("Failed to get coordinates for address: {}", address, e);
        }
        
        // Return default or throw exception. We will return 0.0, 0.0 for now if it fails.
        // It's better to throw an exception to prevent registering with invalid address.
        throw new RuntimeException("Could not resolve coordinates for the given address: " + address);
    }
}
