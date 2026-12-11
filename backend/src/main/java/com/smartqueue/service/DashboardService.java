package com.smartqueue.service;

import com.smartqueue.dto.DashboardDTOs.*;
import com.smartqueue.entity.Business;
import com.smartqueue.entity.Customer;
import com.smartqueue.entity.Queue;
import com.smartqueue.entity.Token;
import com.smartqueue.repository.BusinessRepository;
import com.smartqueue.repository.CustomerRepository;
import com.smartqueue.repository.QueueRepository;
import com.smartqueue.repository.TokenRepository;
import com.smartqueue.repository.OwnerRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.atomic.AtomicLong;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class DashboardService {

    private final QueueRepository queueRepository;
    private final TokenRepository tokenRepository;
    private final BusinessRepository businessRepository;
    private final CustomerRepository customerRepository;
    private final OwnerRepository ownerRepository;

    private static final long CACHE_TTL_MS = 5000L;
    private volatile List<NearbyBusinessDTO> cachedNearbyBusinesses = Collections.emptyList();
    private final AtomicLong nearbyCacheExpiresAt = new AtomicLong(0L);

    public void invalidateNearbyCache() {
        nearbyCacheExpiresAt.set(0L);
    }

    public List<CustomerActiveTokenDTO> getCustomerActiveTokens(String customerId) {
        List<Token> customerTokens = tokenRepository.findByCustomerId(customerId);
        List<CustomerActiveTokenDTO> activeTokens = new ArrayList<>();

        for (Token token : customerTokens) {
            if (com.smartqueue.enums.TokenStatus.WAITING.equals(token.getStatus()) ||
                com.smartqueue.enums.TokenStatus.CALLED.equals(token.getStatus()) ||
                com.smartqueue.enums.TokenStatus.SERVING.equals(token.getStatus()) ||
                com.smartqueue.enums.TokenStatus.HOLD.equals(token.getStatus()) ||
                com.smartqueue.enums.TokenStatus.RECOVERY.equals(token.getStatus())) {
                Queue queue = queueRepository.findById(token.getQueueId()).orElse(null);
                if (queue != null) {
                    Business business = queue.getBusinessId() != null
                            ? businessRepository.findById(queue.getBusinessId()).orElse(null)
                            : null;
                    String businessName = business != null ? business.getBusinessName() : "Unknown Shop";
                    
                    int myTokenNo = token.getPosition() != null ? token.getPosition() : 0;
                    Token servingToken = tokenRepository.findFirstByQueueIdAndStatusOrderByPositionAsc(queue.getId(), com.smartqueue.enums.TokenStatus.SERVING).orElse(null);
                    int currTokenNo = servingToken != null && servingToken.getPosition() != null ? servingToken.getPosition() : 0;
                    
                    activeTokens.add(CustomerActiveTokenDTO.builder()
                            .id(token.getId())
                            .tokenId(token.getTokenId())
                            .status(token.getStatus().name())
                            .businessName(businessName)
                            .queueName(queue.getName())
                            .myTokenNumber(myTokenNo)
                            .currentServing(currTokenNo)
                            .estWaitTime(queue.getAverageServiceTime() != null ? queue.getAverageServiceTime() * Math.max(0, myTokenNo - currTokenNo) : 0)
                            .build());
                }
            }
        }
        return activeTokens;
    }

    public List<NearbyBusinessDTO> getNearbyBusinesses() {
        long now = System.currentTimeMillis();
        if (now < nearbyCacheExpiresAt.get() && !cachedNearbyBusinesses.isEmpty()) {
            return cachedNearbyBusinesses;
        }

        List<Business> businesses = businessRepository.findAll();
        Map<String, List<Queue>> queuesByBusiness = queueRepository.findAll().stream()
                .filter(q -> q.getBusinessId() != null)
                .collect(Collectors.groupingBy(Queue::getBusinessId));

        Set<String> ownerIds = businesses.stream()
                .map(Business::getOwnerId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<String, String> ownerPhones = new java.util.HashMap<>();
        if (!ownerIds.isEmpty()) {
            ownerRepository.findAllById(ownerIds).forEach(owner -> {
                if (owner.getPhoneNumber() != null) {
                    ownerPhones.put(owner.getId(), owner.getPhoneNumber());
                }
            });
        }

        List<NearbyBusinessDTO> result = businesses.stream().map(biz -> {
            List<Queue> bizQueues = queuesByBusiness.getOrDefault(biz.getId(), Collections.emptyList());
            long openQueues = bizQueues.stream().filter(q -> com.smartqueue.enums.QueueStatus.ACTIVE.equals(q.getStatus())).count();

            String contactDetails = biz.getOwnerId() != null
                    ? ownerPhones.getOrDefault(biz.getOwnerId(), "N/A")
                    : "N/A";

            String addressStr = biz.getAddress() != null ? biz.getAddress().getStreet() : "N/A";
            Double lat = null;
            Double lng = null;
            String mapsUrl = null;

            if (biz.getLocation() != null) {
                lat = biz.getLocation().getLatitude();
                lng = biz.getLocation().getLongitude();
            }

            if (lat != null && lng != null) {
                mapsUrl = "https://www.google.com/maps/search/?api=1&query=" + lat + "," + lng;
            } else if (biz.getAddress() != null) {
                List<String> parts = new java.util.ArrayList<>();
                if (biz.getAddress().getDoorNumber() != null && !biz.getAddress().getDoorNumber().trim().isEmpty()) parts.add(biz.getAddress().getDoorNumber().trim());
                if (biz.getAddress().getStreet() != null && !biz.getAddress().getStreet().trim().isEmpty()) parts.add(biz.getAddress().getStreet().trim());
                if (biz.getAddress().getArea() != null && !biz.getAddress().getArea().trim().isEmpty()) parts.add(biz.getAddress().getArea().trim());
                if (biz.getAddress().getCity() != null && !biz.getAddress().getCity().trim().isEmpty()) parts.add(biz.getAddress().getCity().trim());
                if (biz.getAddress().getState() != null && !biz.getAddress().getState().trim().isEmpty()) {
                    String stateZip = biz.getAddress().getState().trim();
                    if (biz.getAddress().getPincode() != null && !biz.getAddress().getPincode().trim().isEmpty()) {
                        stateZip += " " + biz.getAddress().getPincode().trim();
                    }
                    parts.add(stateZip);
                } else if (biz.getAddress().getPincode() != null && !biz.getAddress().getPincode().trim().isEmpty()) {
                    parts.add(biz.getAddress().getPincode().trim());
                }
                if (biz.getAddress().getCountry() != null && !biz.getAddress().getCountry().trim().isEmpty()) parts.add(biz.getAddress().getCountry().trim());
                
                String queryAddr = !parts.isEmpty() ? String.join(", ", parts) : addressStr;
                mapsUrl = "https://www.google.com/maps/search/?api=1&query="
                        + java.net.URLEncoder.encode(queryAddr, StandardCharsets.UTF_8);
            } else {
                mapsUrl = "https://www.google.com/maps";
            }

            return NearbyBusinessDTO.builder()
                    .id(biz.getId())
                    .name(biz.getBusinessName())
                    .category(biz.getBusinessCategory())
                    .address(addressStr)
                    .openQueues((int) openQueues)
                    .distance("2.5 km") // mock distance
                    .openingTime(biz.getTimings() != null && biz.getTimings().getOpeningTime() != null ? biz.getTimings().getOpeningTime() : "09:00 AM")
                    .closingTime(biz.getTimings() != null && biz.getTimings().getClosingTime() != null ? biz.getTimings().getClosingTime() : "09:00 PM")
                    .contactDetails(contactDetails)
                    .isActive(biz.getStatus() == null || "ACTIVE".equals(biz.getStatus().name()))
                    .latitude(lat)
                    .longitude(lng)
                    .googleMapsUrl(mapsUrl)
                    .build();
        }).collect(Collectors.toList());

        List<NearbyBusinessDTO> snapshot = Collections.unmodifiableList(result);
        cachedNearbyBusinesses = snapshot;
        nearbyCacheExpiresAt.set(System.currentTimeMillis() + CACHE_TTL_MS);
        return snapshot;
    }

    public List<OwnerQueueDTO> getOwnerQueues(String ownerId) {
        // Find business for owner
        Business business = businessRepository.findAll().stream()
                .filter(b -> Objects.equals(ownerId, b.getOwnerId()))
                .findFirst().orElse(null);

        if (business == null) return new ArrayList<>();

        List<Queue> queues = queueRepository.findByBusinessId(business.getId());
        return queues.stream().map(q -> {
            List<Token> tokens = tokenRepository.findByQueueIdAndStatus(q.getId(), com.smartqueue.enums.TokenStatus.WAITING);
            
            List<OwnerQueueDTO.TokenInfo> recentTokens = tokens.stream()
                    .limit(5)
                    .map(t -> {
                        Customer c = t.getCustomerId() != null
                                ? customerRepository.findById(t.getCustomerId()).orElse(null)
                                : null;
                        String cName = c != null ? c.getName()
                                : (t.getCustomerName() != null ? t.getCustomerName() : "Unknown");
                        return OwnerQueueDTO.TokenInfo.builder()
                                .number(t.getPosition() != null ? t.getPosition() : 0)
                                .name(cName)
                                .status(t.getStatus().name())
                                .build();
                    }).collect(Collectors.toList());

            return OwnerQueueDTO.builder()
                    .id(q.getId())
                    .name(q.getName())
                    .status(q.getStatus().name())
                    .currentToken(0) // changed from int
                    .totalWaiting(tokens.size())
                    .estWaitTime(q.getAverageServiceTime() != null ? q.getAverageServiceTime() * tokens.size() : 0)
                    .recentTokens(recentTokens)
                    .build();
        }).collect(Collectors.toList());
    }
}
