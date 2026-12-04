package com.issuehub.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaPolicyRequest {

    @NotNull(message = "Response hours is required")
    @Min(value = 1, message = "Response hours must be at least 1")
    private Integer responseHours;

    @NotNull(message = "Resolution hours is required")
    @Min(value = 1, message = "Resolution hours must be at least 1")
    private Integer resolutionHours;

    @Min(value = 10, message = "Warning threshold must be between 10 and 99")
    @Max(value = 99, message = "Warning threshold must be between 10 and 99")
    private Integer warningThresholdPercent;

    private Boolean autoEscalateOnBreach;

    private Boolean isActive;
}
