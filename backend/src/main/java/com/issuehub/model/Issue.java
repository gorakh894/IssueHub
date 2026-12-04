package com.issuehub.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Issue Document - MongoDB entity for issue tracking
 */
@Document(collection = "issues")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Issue {

    @Id
    private String id;

    @Indexed(unique = true)
    private String issueId; // ISS-2026-0001

    private String title;

    private String description;

    @Indexed
    private String categoryId;

    private String categoryName; // Denormalized for quick access

    @Indexed
    private String departmentId;

    private String departmentName;

    private String buildingId;

    @Indexed
    private String reportedBy; // User ID

    private String reportedByName; // Denormalized

    @Indexed
    private String assignedTo; // Technician User ID

    private String assignedToName; // Denormalized

    private Location location;

    @Indexed
    private Priority priority;

    @Indexed
    private Status status;

    @Builder.Default
    private List<String> attachments = new ArrayList<>();

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    private LocalDateTime resolvedAt;

    private LocalDateTime closedAt;

    // SLA fields
    private LocalDateTime slaDeadline;
    private Boolean slaBreached;
    private Boolean slaWarningNotified;
    private Boolean slaBreachNotified;

    // Review & approval fields
    private ReviewStatus reviewStatus;
    private String rejectionReason;
    private String reviewedBy;
    private String reviewedByName;
    private LocalDateTime reviewedAt;

    // Technician assignment acceptance
    private AssignmentStatus assignmentStatus;
    private String assignmentRejectionReason;

    // Structured resolution & reporter confirmation feedback
    private Resolution resolution;
    private Feedback feedback;

    // Department Head recommendation & escalation
    private String recommendedTechnicianId;
    private String recommendedTechnicianName;
    private Boolean escalated;
    private LocalDateTime escalatedAt;
    private String escalationNote;

    /**
     * Issue Status Enum
     */
    public enum Status {
        REPORTED,
        UNDER_REVIEW,
        ASSIGNED,
        IN_PROGRESS,
        RESOLVED,
        CLOSED,
        REOPENED,
        CANCELLED,
        ON_HOLD
    }

    /**
     * Review Status Enum
     */
    public enum ReviewStatus {
        PENDING,
        APPROVED,
        REJECTED
    }

    /**
     * Assignment Status Enum
     */
    public enum AssignmentStatus {
        PENDING_ACCEPTANCE,
        ACCEPTED,
        REJECTED
    }

    /**
     * Priority Enum
     */
    public enum Priority {
        LOW,
        MEDIUM,
        HIGH,
        CRITICAL
    }

    /**
     * Location embedded document
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Location {
        private String building;
        private String floor;
        private String room;
    }

    /**
     * Technician Resolution embedded document
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Resolution {
        private String summary;
        private String workDetails;
        @Builder.Default
        private List<String> workPhotos = new ArrayList<>();
        private String resolvedBy;
        private String resolvedByName;
        private LocalDateTime submittedAt;
    }

    /**
     * Reporter Confirmation & Feedback embedded document
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class Feedback {
        private Boolean confirmed;
        private Integer rating;
        private String comment;
        private LocalDateTime confirmedAt;
    }
}
