package com.networkiq.dto;

import lombok.*;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransferHistoryDto {
    private Long id;
    private String action;
    private String description;
    private PerformedByDto performedBy;
    private LocalDateTime createdAt;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class PerformedByDto {
        private Long id;
        private String username;
        private String email;
    }
}
