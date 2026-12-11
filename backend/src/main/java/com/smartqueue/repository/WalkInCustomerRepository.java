package com.smartqueue.repository;

import com.smartqueue.entity.WalkInCustomer;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WalkInCustomerRepository extends MongoRepository<WalkInCustomer, String> {
    List<WalkInCustomer> findByBusinessId(String businessId);
    List<WalkInCustomer> findByQueueId(String queueId);
}
