package com.smartqueue.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "shop_owners")
public class ShopOwner {
    @Id
    private String id;

    private String ownerName;
    private String shopName;
    private String email;
    private String password;
    private String publicPhoneNumber;
    private String textAddress;

    private ShopCategory shopCategory;

    private Double latitude;
    private Double longitude;
}
