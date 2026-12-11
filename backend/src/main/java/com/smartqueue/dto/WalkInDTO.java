package com.smartqueue.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WalkInDTO {
    private String queueId;
    @NotBlank(message = "Customer name is required")
    private String customerName;
    private String phoneNumber;
    private String reason;
    @Pattern(regexp = "^(NORMAL|PRIORITY|EMERGENCY)$", message = "Priority must be NORMAL, PRIORITY, or EMERGENCY")
    private String priority;
}
