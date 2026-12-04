package com.issuehub.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * Platform System Settings Document (singleton configuration)
 */
@Document(collection = "system_settings")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SystemSetting {

    @Id
    @Builder.Default
    private String id = "default";

    @Builder.Default
    private String institutionName = "IssueHub Campus";

    @Builder.Default
    private String supportEmail = "support@issuehub.edu";

    @Builder.Default
    private Boolean allowPublicRegistration = true;

    @Builder.Default
    private Integer maxAttachmentsPerIssue = 5;

    @Builder.Default
    private Boolean slaMonitoringEnabled = true;

    private String updatedBy;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
