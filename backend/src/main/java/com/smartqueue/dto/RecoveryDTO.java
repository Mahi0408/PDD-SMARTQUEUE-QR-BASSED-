package com.smartqueue.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RecoveryDTO {
    private String recoveryId;
    private String queueId;
    private String customerName;
    private int originalTokenNumber;
    private String missedTime;
    private String recoveryTime;
    private String reason;
    private String status;
}
