package com.smartqueue.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BusinessAddress {
    private String doorNumber;
    private String street;
    private String area;
    private String landmark;
    private String city;
    private String state;
    private String pincode;
    private String country;
}
