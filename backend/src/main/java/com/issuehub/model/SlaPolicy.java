package com.issuehub.model;

import com.issuehub.model.Issue.Priority;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

/**
 * SLA Policy Document - Configurable SLA deadlines and escalation rules per priority
 */
@Document(collection = "sla_policies")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SlaPolicy {

    @Id
    private String id;

    @Indexed(unique = true)
    private Priority priority;

    private Integer responseHours;

    private Integer resolutionHours;

    @Builder.Default
    private Integer warningThresholdPercent = 80;

    @Builder.Default
    private Boolean autoEscalateOnBreach = false;

    @Builder.Default
    private Boolean isActive = true;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
