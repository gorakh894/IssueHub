package com.issuehub.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BuildingRequest {

    @NotBlank(message = "Building name is required")
    @Size(min = 2, max = 100, message = "Building name must be between 2 and 100 characters")
    private String name;

    @Size(max = 20, message = "Code must not exceed 20 characters")
    private String code;

    @Min(value = 1, message = "Floors must be at least 1")
    private Integer floors;

    private String departmentId;

    @Size(max = 300, message = "Description must not exceed 300 characters")
    private String description;
}
