package com.networkiq.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StockRequestDto {
    private Long sourceStoreId;
    private Long sourceWarehouseId;

    private Long destinationStoreId;
    private Long destinationWarehouseId;

    @NotNull(message = "Product ID is required")
    private Long productId;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Requested quantity must be at least 1")
    private Integer quantity;

    @Size(max = 500, message = "Note cannot exceed 500 characters")
    private String note;
}
