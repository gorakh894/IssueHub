package com.issuehub.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Assignment Response Request DTO - For Technician accepting or rejecting an assignment
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AssignmentResponseRequest {

    @NotNull(message = "Acceptance decision is required")
    private Boolean accepted;

    private String reason;
}
