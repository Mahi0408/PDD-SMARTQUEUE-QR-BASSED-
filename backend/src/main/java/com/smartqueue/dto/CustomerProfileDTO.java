package com.smartqueue.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerProfileDTO {
    private String name;
    private String username;
    @Email(message = "Invalid email format")
    private String email;
    private String phoneNumber;
    private String gender;
    @Min(value = 0, message = "Age must be non-negative")
    @Max(value = 120, message = "Age must be at most 120")
    private Integer age;
    private String accessibilityNeeds;
}
