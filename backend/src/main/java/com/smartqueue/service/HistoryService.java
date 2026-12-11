package com.smartqueue.service;

import com.smartqueue.entity.QueueHistory;
import com.smartqueue.repository.QueueHistoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class HistoryService {

    private final QueueHistoryRepository queueHistoryRepository;

    public List<QueueHistory> getHistoryForBusiness(String businessId) {
        // Find all history and filter by businessId since QueueHistory has a businessId field
        return queueHistoryRepository.findAll().stream()
                .filter(history -> businessId.equals(history.getBusinessId()) || history.getBusinessId() == null) // fallback if businessId isn't perfectly populated
                .collect(Collectors.toList());
    }

    public void clearHistory(List<String> historyIds) {
        if (historyIds == null || historyIds.isEmpty()) {
            return;
        }
        queueHistoryRepository.deleteAllById(historyIds);
    }

    public void clearAllHistoryForBusiness(String businessId) {
        List<QueueHistory> toDelete = getHistoryForBusiness(businessId);
        queueHistoryRepository.deleteAll(toDelete);
    }
}
