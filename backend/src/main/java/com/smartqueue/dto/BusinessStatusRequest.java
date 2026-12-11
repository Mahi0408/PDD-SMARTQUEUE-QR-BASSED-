package com.smartqueue.dto;

import com.smartqueue.entity.BusinessStatus;
import lombok.Data;

@Data
public class BusinessStatusRequest {
    private BusinessStatus status;
}
