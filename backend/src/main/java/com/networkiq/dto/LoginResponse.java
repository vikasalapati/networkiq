package com.networkiq.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class LoginResponse {
    private String token;
    @Builder.Default
    private String tokenType = "Bearer";
    private String username;
    private String email;
    private String role;
    private Long assignedStoreId;
    private String assignedStoreName;
    private Long assignedWarehouseId;
    private String assignedWarehouseName;
}
