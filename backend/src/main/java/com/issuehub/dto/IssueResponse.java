package com.issuehub.dto;

import com.issuehub.model.Issue;
import com.issuehub.model.Issue.AssignmentStatus;
import com.issuehub.model.Issue.Priority;
import com.issuehub.model.Issue.ReviewStatus;
import com.issuehub.model.Issue.Status;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Issue Response DTO - Returns issue information
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class IssueResponse {

    private String id;
    private String issueId;
    private String title;
    private String description;
    private String categoryId;
    private String categoryName;
    private String departmentId;
    private String departmentName;
    private String buildingId;
    private String reportedBy;
    private String reportedByName;
    private String assignedTo;
    private String assignedToName;
    private LocationResponse location;
    private Priority priority;
    private Status status;
    private List<String> attachments;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime resolvedAt;
    private LocalDateTime closedAt;
    private LocalDateTime slaDeadline;
    private Boolean slaBreached;
    private ReviewStatus reviewStatus;
    private String rejectionReason;
    private String reviewedBy;
    private String reviewedByName;
    private LocalDateTime reviewedAt;
    private AssignmentStatus assignmentStatus;
    private String assignmentRejectionReason;
    private ResolutionResponse resolution;
    private FeedbackResponse feedback;
    private String recommendedTechnicianId;
    private String recommendedTechnicianName;
    private Boolean escalated;
    private LocalDateTime escalatedAt;
    private String escalationNote;

    /**
     * Convert Issue entity to IssueResponse DTO
     */
    public static IssueResponse fromIssue(Issue issue) {
        LocationResponse locationResponse = null;
        if (issue.getLocation() != null) {
            locationResponse = LocationResponse.builder()
                    .building(issue.getLocation().getBuilding())
                    .floor(issue.getLocation().getFloor())
                    .room(issue.getLocation().getRoom())
                    .build();
        }

        ResolutionResponse resolutionResponse = null;
        if (issue.getResolution() != null) {
            resolutionResponse = ResolutionResponse.builder()
                    .summary(issue.getResolution().getSummary())
                    .workDetails(issue.getResolution().getWorkDetails())
                    .workPhotos(issue.getResolution().getWorkPhotos())
                    .resolvedBy(issue.getResolution().getResolvedBy())
                    .resolvedByName(issue.getResolution().getResolvedByName())
                    .submittedAt(issue.getResolution().getSubmittedAt())
                    .build();
        }

        FeedbackResponse feedbackResponse = null;
        if (issue.getFeedback() != null) {
            feedbackResponse = FeedbackResponse.builder()
                    .confirmed(issue.getFeedback().getConfirmed())
                    .rating(issue.getFeedback().getRating())
                    .comment(issue.getFeedback().getComment())
                    .confirmedAt(issue.getFeedback().getConfirmedAt())
                    .build();
        }

        return IssueResponse.builder()
                .id(issue.getId())
                .issueId(issue.getIssueId())
                .title(issue.getTitle())
                .description(issue.getDescription())
                .categoryId(issue.getCategoryId())
                .categoryName(issue.getCategoryName())
                .departmentId(issue.getDepartmentId())
                .departmentName(issue.getDepartmentName())
                .buildingId(issue.getBuildingId())
                .reportedBy(issue.getReportedBy())
                .reportedByName(issue.getReportedByName())
                .assignedTo(issue.getAssignedTo())
                .assignedToName(issue.getAssignedToName())
                .location(locationResponse)
                .priority(issue.getPriority())
                .status(issue.getStatus())
                .attachments(issue.getAttachments())
                .createdAt(issue.getCreatedAt())
                .updatedAt(issue.getUpdatedAt())
                .resolvedAt(issue.getResolvedAt())
                .closedAt(issue.getClosedAt())
                .slaDeadline(issue.getSlaDeadline())
                .slaBreached(issue.getSlaBreached())
                .reviewStatus(issue.getReviewStatus())
                .rejectionReason(issue.getRejectionReason())
                .reviewedBy(issue.getReviewedBy())
                .reviewedByName(issue.getReviewedByName())
                .reviewedAt(issue.getReviewedAt())
                .assignmentStatus(issue.getAssignmentStatus())
                .assignmentRejectionReason(issue.getAssignmentRejectionReason())
                .resolution(resolutionResponse)
                .feedback(feedbackResponse)
                .recommendedTechnicianId(issue.getRecommendedTechnicianId())
                .recommendedTechnicianName(issue.getRecommendedTechnicianName())
                .escalated(issue.getEscalated())
                .escalatedAt(issue.getEscalatedAt())
                .escalationNote(issue.getEscalationNote())
                .build();
    }

    /**
     * Location Response DTO
     */
    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class LocationResponse {
        private String building;
        private String floor;
        private String room;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class ResolutionResponse {
        private String summary;
        private String workDetails;
        private List<String> workPhotos;
        private String resolvedBy;
        private String resolvedByName;
        private LocalDateTime submittedAt;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class FeedbackResponse {
        private Boolean confirmed;
        private Integer rating;
        private String comment;
        private LocalDateTime confirmedAt;
    }
}
