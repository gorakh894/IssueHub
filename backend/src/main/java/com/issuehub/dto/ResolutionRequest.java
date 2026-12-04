package com.issuehub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Resolution Request DTO - For submitting structured resolution & work photos
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ResolutionRequest {

    @NotBlank(message = "Resolution summary is required")
    @Size(min = 5, max = 500, message = "Summary must be between 5 and 500 characters")
    private String summary;

    @NotBlank(message = "Work details are required")
    @Size(min = 10, max = 2000, message = "Work details must be between 10 and 2000 characters")
    private String workDetails;

    private List<String> workPhotos;
}
