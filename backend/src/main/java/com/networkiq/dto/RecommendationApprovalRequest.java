package com.networkiq.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RecommendationApprovalRequest {
    @NotBlank(message = "Status is required (APPROVED or REJECTED)")
    private String status;

    private Integer quantity; // Optional override quantity for MODIFIED status

    @Size(max = 500, message = "Decision note cannot exceed 500 characters")
    private String decisionNote; // Optional comment from the approving/denying manager
}
