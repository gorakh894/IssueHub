package com.issuehub.service;

import com.issuehub.dto.*;
import com.issuehub.exception.BadRequestException;
import com.issuehub.exception.ResourceNotFoundException;
import com.issuehub.exception.UnauthorizedException;
import com.issuehub.model.*;
import com.issuehub.model.Issue.Priority;
import com.issuehub.model.Issue.Status;
import com.issuehub.repository.*;
import lombok.RequiredArgsConstructor;
import org.bson.Document;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.Year;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.function.Consumer;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Issue Service
 * Business logic for issue operations
 */
@Service
@RequiredArgsConstructor
public class IssueService {

    private final IssueRepository issueRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final DepartmentRepository departmentRepository;
    private final CommentRepository commentRepository;
    private final IssueHistoryRepository historyRepository;
    private final NotificationService notificationService;
    private final SlaPolicyService slaPolicyService;
    private final AuditLogService auditLogService;
    private final MongoTemplate mongoTemplate;

    /**
     * Create new issue
     */
    @Transactional
    public IssueResponse createIssue(IssueRequest request, String userEmail) {
        // Get user
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Validate category
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", request.getCategoryId()));

        if (!category.getIsActive()) {
            throw new BadRequestException("Category is not active");
        }

        // Generate issue ID
        String issueId = generateIssueId();

        // Calculate SLA deadline
        LocalDateTime slaDeadline = calculateSlaDeadline(request.getPriority());

        // Create issue location
        Issue.Location location = Issue.Location.builder()
                .building(request.getLocation().getBuilding())
                .floor(request.getLocation().getFloor())
                .room(request.getLocation().getRoom())
                .build();

        // Resolve optional department (or fallback to user's department)
        String resolvedDepartmentId = request.getDepartmentId();
        String resolvedDepartmentName = user.getDepartment();
        if (resolvedDepartmentId != null && !resolvedDepartmentId.isBlank()) {
            Department dept = departmentRepository.findById(resolvedDepartmentId.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", request.getDepartmentId()));
            resolvedDepartmentId = dept.getId();
            resolvedDepartmentName = dept.getName();
        } else if (user.getDepartmentId() != null && !user.getDepartmentId().isBlank()) {
            resolvedDepartmentId = user.getDepartmentId();
        }

        // Create issue
        Issue issue = Issue.builder()
                .issueId(issueId)
                .title(request.getTitle())
                .description(request.getDescription())
                .categoryId(category.getId())
                .categoryName(category.getName())
                .departmentId(resolvedDepartmentId)
                .departmentName(resolvedDepartmentName)
                .buildingId(request.getBuildingId())
                .reportedBy(user.getId())
                .reportedByName(user.getName())
                .location(location)
                .priority(request.getPriority())
                .status(Status.REPORTED)
                .reviewStatus(Issue.ReviewStatus.PENDING)
                .attachments(request.getAttachments() != null ? request.getAttachments() : List.of())
                .slaDeadline(slaDeadline)
                .slaBreached(false)
                .escalated(false)
                .build();

        Issue savedIssue = issueRepository.save(issue);

        // Create history entry
        createHistoryEntry(savedIssue.getId(), user.getId(), user.getName(),
                "CREATED", null, "Issue created", "Issue reported");

        // Notify active managers and admins of new issue
        notifyManagersAndAdmins(user.getId(), recipientId ->
                notificationService.notifyIssueCreated(recipientId, savedIssue.getId(), savedIssue.getTitle()));

        auditLogService.log(user, "ISSUE_CREATED", "ISSUE", savedIssue.getIssueId(),
                "Reported issue: " + savedIssue.getTitle() + " [" + savedIssue.getPriority() + "]");

        return IssueResponse.fromIssue(savedIssue);
    }

    /**
     * Get all issues with pagination
     */
    public Page<IssueResponse> getAllIssues(Pageable pageable) {
        return issueRepository.findAll(pageable)
                .map(IssueResponse::fromIssue);
    }

    /**
     * Get issue by ID
     */
    public IssueResponse getIssueById(String id) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        return IssueResponse.fromIssue(issue);
    }

    /**
     * Get issue by issueId (ISS-2026-0001)
     */
    public IssueResponse getIssueByIssueId(String issueId) {
        Issue issue = issueRepository.findByIssueId(issueId)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "issueId", issueId));
        return IssueResponse.fromIssue(issue);
    }

    /**
     * Update issue
     */
    @Transactional
    public IssueResponse updateIssue(String id, IssueRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isPrivileged = isSupervisor(user);
        if (!isPrivileged && !user.getId().equals(issue.getReportedBy())) {
            throw new UnauthorizedException("You can only update issues you reported");
        }

        // Validate category
        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", request.getCategoryId()));

        // Update fields
        issue.setTitle(request.getTitle());
        issue.setDescription(request.getDescription());
        issue.setCategoryId(category.getId());
        issue.setCategoryName(category.getName());

        Issue.Location location = Issue.Location.builder()
                .building(request.getLocation().getBuilding())
                .floor(request.getLocation().getFloor())
                .room(request.getLocation().getRoom())
                .build();
        issue.setLocation(location);

        if (request.getAttachments() != null) {
            issue.setAttachments(request.getAttachments());
        }

        Issue updatedIssue = issueRepository.save(issue);

        // Create history entry
        createHistoryEntry(issue.getId(), user.getId(), user.getName(),
                "UPDATED", null, "Issue updated", "Issue details updated");

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Delete issue
     */
    @Transactional
    public void deleteIssue(String id) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));

        // Delete related comments and history
        commentRepository.deleteByIssueId(id);
        historyRepository.deleteByIssueId(id);

        issueRepository.delete(issue);
        auditLogService.logCurrentActor("ISSUE_DELETED", "ISSUE", issue.getIssueId(),
                "Deleted issue: " + issue.getTitle());
    }

    /**
     * Update issue status
     */
    @Transactional
    public IssueResponse updateStatus(String id, StatusUpdateRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Validate status transition
        validateStatusTransition(issue.getStatus(), request.getStatus());

        Status oldStatus = issue.getStatus();
        issue.setStatus(request.getStatus());

        // Update timestamps based on status
        if (request.getStatus() == Status.RESOLVED) {
            issue.setResolvedAt(LocalDateTime.now());
        } else if (request.getStatus() == Status.CLOSED) {
            issue.setClosedAt(LocalDateTime.now());
        }

        // Check SLA breach
        if (issue.getSlaDeadline() != null && LocalDateTime.now().isAfter(issue.getSlaDeadline())) {
            issue.setSlaBreached(true);
        }

        Issue updatedIssue = issueRepository.save(issue);

        // Create history entry
        createHistoryEntry(issue.getId(), user.getId(), user.getName(),
                "STATUS_CHANGE", oldStatus.name(), request.getStatus().name(), request.getComment());

        // Notify reporter and assignee of status change
        for (String recipientId : getNotificationRecipients(updatedIssue, user.getId())) {
            switch (request.getStatus()) {
                case RESOLVED -> notificationService.notifyIssueResolved(recipientId, updatedIssue.getId(), updatedIssue.getTitle());
                case CLOSED -> notificationService.notifyIssueClosed(recipientId, updatedIssue.getId(), updatedIssue.getTitle());
                case REOPENED -> notificationService.notifyIssueReopened(recipientId, updatedIssue.getId(), updatedIssue.getTitle());
                default -> notificationService.notifyStatusChanged(
                        recipientId, updatedIssue.getId(), updatedIssue.getTitle(), request.getStatus().name());
            }
        }

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Update issue priority
     */
    @Transactional
    public IssueResponse updatePriority(String id, PriorityUpdateRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Priority oldPriority = issue.getPriority();
        issue.setPriority(request.getPriority());

        // Recalculate SLA deadline
        issue.setSlaDeadline(calculateSlaDeadline(request.getPriority()));

        Issue updatedIssue = issueRepository.save(issue);

        // Create history entry
        createHistoryEntry(issue.getId(), user.getId(), user.getName(),
                "PRIORITY_CHANGE", oldPriority.name(), request.getPriority().name(), request.getComment());

        // Notify reporter and assignee of priority change
        for (String recipientId : getNotificationRecipients(updatedIssue, user.getId())) {
            notificationService.notifyPriorityChanged(
                    recipientId, updatedIssue.getId(), updatedIssue.getTitle(), request.getPriority().name());
        }

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Assign issue to technician
     */
    @Transactional
    public IssueResponse assignIssue(String id, AssignmentRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));

        User manager = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        User technician = userRepository.findById(request.getTechnicianId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getTechnicianId()));

        // Validate technician role
        if (technician.getRole() != User.UserRole.TECHNICIAN) {
            throw new BadRequestException("User is not a technician");
        }

        String oldTechnicianName = issue.getAssignedToName();
        issue.setAssignedTo(technician.getId());
        issue.setAssignedToName(technician.getName());
        issue.setStatus(Status.ASSIGNED);
        issue.setAssignmentStatus(Issue.AssignmentStatus.PENDING_ACCEPTANCE);
        issue.setAssignmentRejectionReason(null);
        if (issue.getReviewStatus() == null || issue.getReviewStatus() == Issue.ReviewStatus.PENDING) {
            issue.setReviewStatus(Issue.ReviewStatus.APPROVED);
        }

        Issue updatedIssue = issueRepository.save(issue);

        // Create history entry
        String action = oldTechnicianName == null ? "ASSIGNMENT" : "REASSIGNMENT";
        createHistoryEntry(issue.getId(), manager.getId(), manager.getName(),
                action, oldTechnicianName, technician.getName(), request.getComment());

        // Notify assigned technician and issue reporter
        if (!technician.getId().equals(manager.getId())) {
            if (oldTechnicianName == null) {
                notificationService.notifyIssueAssigned(technician.getId(), updatedIssue.getId(), updatedIssue.getTitle());
            } else {
                notificationService.notifyIssueReassigned(technician.getId(), updatedIssue.getId(), updatedIssue.getTitle());
            }
        }
        if (updatedIssue.getReportedBy() != null
                && !updatedIssue.getReportedBy().equals(manager.getId())
                && !updatedIssue.getReportedBy().equals(technician.getId())) {
            notificationService.notifyStatusChanged(
                    updatedIssue.getReportedBy(), updatedIssue.getId(), updatedIssue.getTitle(), Status.ASSIGNED.name());
        }

        auditLogService.log(manager, "ISSUE_" + action, "ISSUE", updatedIssue.getIssueId(),
                "Assigned to " + technician.getName() + (oldTechnicianName != null ? " (was " + oldTechnicianName + ")" : ""));

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Review (approve or reject) a reported issue (Manager/Admin)
     */
    @Transactional
    public IssueResponse reviewIssue(String id, ReviewRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        User reviewer = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (issue.getStatus() == Status.CLOSED || issue.getStatus() == Status.CANCELLED) {
            throw new BadRequestException("Cannot review a closed or cancelled issue");
        }

        boolean approved = Boolean.TRUE.equals(request.getApproved());
        if (!approved && (request.getReason() == null || request.getReason().trim().isEmpty())) {
            throw new BadRequestException("Rejection reason is required when rejecting an issue");
        }

        Status oldStatus = issue.getStatus();
        issue.setReviewedBy(reviewer.getId());
        issue.setReviewedByName(reviewer.getName());
        issue.setReviewedAt(LocalDateTime.now());

        if (approved) {
            issue.setReviewStatus(Issue.ReviewStatus.APPROVED);
            issue.setRejectionReason(null);
            if (issue.getStatus() == Status.REPORTED) {
                issue.setStatus(Status.UNDER_REVIEW);
            }
        } else {
            issue.setReviewStatus(Issue.ReviewStatus.REJECTED);
            issue.setRejectionReason(request.getReason().trim());
            issue.setStatus(Status.CANCELLED);
        }

        Issue updatedIssue = issueRepository.save(issue);
        createHistoryEntry(
                updatedIssue.getId(),
                reviewer.getId(),
                reviewer.getName(),
                approved ? "REVIEW_APPROVED" : "REVIEW_REJECTED",
                oldStatus.name(),
                updatedIssue.getStatus().name(),
                request.getReason()
        );

        if (updatedIssue.getReportedBy() != null && !updatedIssue.getReportedBy().equals(reviewer.getId())) {
            notificationService.notifyStatusChanged(
                    updatedIssue.getReportedBy(),
                    updatedIssue.getId(),
                    updatedIssue.getTitle(),
                    updatedIssue.getStatus().name()
            );
        }

        auditLogService.log(reviewer, approved ? "ISSUE_APPROVED" : "ISSUE_REJECTED", "ISSUE", updatedIssue.getIssueId(),
                approved ? "Approved issue" : "Rejected issue: " + request.getReason().trim());

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Technician accepts or rejects an assignment
     */
    @Transactional
    public IssueResponse respondToAssignment(String id, AssignmentResponseRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (issue.getStatus() != Status.ASSIGNED) {
            throw new BadRequestException("Only assigned issues can be accepted or rejected");
        }

        boolean isPrivileged = isSupervisor(actor);
        if (!isPrivileged && !actor.getId().equals(issue.getAssignedTo())) {
            throw new UnauthorizedException("You can only respond to issues assigned to you");
        }

        boolean accepted = Boolean.TRUE.equals(request.getAccepted());
        if (!accepted && (request.getReason() == null || request.getReason().trim().isEmpty())) {
            throw new BadRequestException("Reason is required when rejecting an assignment");
        }

        Status oldStatus = issue.getStatus();
        if (accepted) {
            issue.setAssignmentStatus(Issue.AssignmentStatus.ACCEPTED);
            issue.setAssignmentRejectionReason(null);
            issue.setStatus(Status.IN_PROGRESS);
        } else {
            issue.setAssignmentStatus(Issue.AssignmentStatus.REJECTED);
            issue.setAssignmentRejectionReason(request.getReason().trim());
            issue.setAssignedTo(null);
            issue.setAssignedToName(null);
            issue.setStatus(Status.UNDER_REVIEW);
        }

        Issue updatedIssue = issueRepository.save(issue);
        createHistoryEntry(
                updatedIssue.getId(),
                actor.getId(),
                actor.getName(),
                accepted ? "ASSIGNMENT_ACCEPTED" : "ASSIGNMENT_REJECTED",
                oldStatus.name(),
                updatedIssue.getStatus().name(),
                request.getReason()
        );

        if (accepted) {
            if (updatedIssue.getReportedBy() != null && !updatedIssue.getReportedBy().equals(actor.getId())) {
                notificationService.notifyStatusChanged(
                        updatedIssue.getReportedBy(),
                        updatedIssue.getId(),
                        updatedIssue.getTitle(),
                        Status.IN_PROGRESS.name()
                );
            }
        } else {
            notifyManagersAndAdmins(actor.getId(), managerId ->
                    notificationService.notifyStatusChanged(
                            managerId,
                            updatedIssue.getId(),
                            updatedIssue.getTitle(),
                            Status.UNDER_REVIEW.name()
                    ));
        }

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Submit structured resolution with work details & photos (Technician/Manager/Admin)
     */
    @Transactional
    public IssueResponse submitResolution(String id, ResolutionRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (issue.getStatus() == Status.CLOSED || issue.getStatus() == Status.CANCELLED) {
            throw new BadRequestException("Cannot submit resolution for a closed or cancelled issue");
        }

        boolean isPrivileged = isSupervisor(actor);
        if (!isPrivileged && !actor.getId().equals(issue.getAssignedTo())) {
            throw new UnauthorizedException("Only the assigned technician can resolve this issue");
        }

        Status oldStatus = issue.getStatus();
        Issue.Resolution resolution = Issue.Resolution.builder()
                .summary(request.getSummary().trim())
                .workDetails(request.getWorkDetails().trim())
                .workPhotos(request.getWorkPhotos() != null ? request.getWorkPhotos() : List.of())
                .resolvedBy(actor.getId())
                .resolvedByName(actor.getName())
                .submittedAt(LocalDateTime.now())
                .build();

        issue.setResolution(resolution);
        issue.setStatus(Status.RESOLVED);
        issue.setResolvedAt(LocalDateTime.now());
        if (issue.getSlaDeadline() != null && LocalDateTime.now().isAfter(issue.getSlaDeadline())) {
            issue.setSlaBreached(true);
        }

        Issue updatedIssue = issueRepository.save(issue);
        createHistoryEntry(
                updatedIssue.getId(),
                actor.getId(),
                actor.getName(),
                "RESOLUTION_SUBMITTED",
                oldStatus.name(),
                Status.RESOLVED.name(),
                request.getSummary()
        );

        if (updatedIssue.getReportedBy() != null && !updatedIssue.getReportedBy().equals(actor.getId())) {
            notificationService.notifyIssueResolved(
                    updatedIssue.getReportedBy(), updatedIssue.getId(), updatedIssue.getTitle());
        }

        auditLogService.log(actor, "ISSUE_RESOLVED", "ISSUE", updatedIssue.getIssueId(),
                "Submitted resolution: " + request.getSummary());

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Reporter confirms resolution and closes issue (with optional rating & feedback)
     */
    @Transactional
    public IssueResponse confirmResolution(String id, ResolutionConfirmRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isPrivileged = isSupervisor(actor);
        if (!isPrivileged && !actor.getId().equals(issue.getReportedBy())) {
            throw new UnauthorizedException("Only the issue reporter or an admin can confirm resolution");
        }

        if (issue.getStatus() != Status.RESOLVED) {
            throw new BadRequestException("Only resolved issues can be confirmed");
        }

        Issue.Feedback feedback = Issue.Feedback.builder()
                .confirmed(true)
                .rating(request != null ? request.getRating() : null)
                .comment(request != null ? request.getComment() : null)
                .confirmedAt(LocalDateTime.now())
                .build();

        issue.setFeedback(feedback);
        issue.setStatus(Status.CLOSED);
        issue.setClosedAt(LocalDateTime.now());

        Issue updatedIssue = issueRepository.save(issue);
        createHistoryEntry(
                updatedIssue.getId(),
                actor.getId(),
                actor.getName(),
                "RESOLUTION_CONFIRMED",
                Status.RESOLVED.name(),
                Status.CLOSED.name(),
                request != null ? request.getComment() : "Resolution confirmed"
        );

        if (updatedIssue.getAssignedTo() != null && !updatedIssue.getAssignedTo().equals(actor.getId())) {
            notificationService.notifyIssueClosed(
                    updatedIssue.getAssignedTo(), updatedIssue.getId(), updatedIssue.getTitle());
        }

        auditLogService.log(actor, "ISSUE_CLOSED", "ISSUE", updatedIssue.getIssueId(),
                "Resolution confirmed" + (feedback.getRating() != null ? " (rating=" + feedback.getRating() + "/5)" : ""));

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Reporter or Manager/Admin reopens a resolved or closed issue
     */
    @Transactional
    public IssueResponse reopenIssue(String id, ResolutionConfirmRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        boolean isPrivileged = isSupervisor(actor);
        if (!isPrivileged && !actor.getId().equals(issue.getReportedBy())) {
            throw new UnauthorizedException("Only the issue reporter or an admin can reopen this issue");
        }

        if (issue.getStatus() != Status.RESOLVED && issue.getStatus() != Status.CLOSED) {
            throw new BadRequestException("Only resolved or closed issues can be reopened");
        }

        if (request == null || request.getComment() == null || request.getComment().trim().isEmpty()) {
            throw new BadRequestException("Please provide a reason for reopening this issue");
        }

        Status oldStatus = issue.getStatus();
        issue.setStatus(Status.REOPENED);
        issue.setResolvedAt(null);
        issue.setClosedAt(null);

        Issue updatedIssue = issueRepository.save(issue);
        createHistoryEntry(
                updatedIssue.getId(),
                actor.getId(),
                actor.getName(),
                "ISSUE_REOPENED",
                oldStatus.name(),
                Status.REOPENED.name(),
                request.getComment().trim()
        );

        if (updatedIssue.getAssignedTo() != null && !updatedIssue.getAssignedTo().equals(actor.getId())) {
            notificationService.notifyIssueReopened(
                    updatedIssue.getAssignedTo(), updatedIssue.getId(), updatedIssue.getTitle());
        }
        notifyManagersAndAdmins(actor.getId(), managerId ->
                notificationService.notifyIssueReopened(managerId, updatedIssue.getId(), updatedIssue.getTitle()));

        auditLogService.log(actor, "ISSUE_REOPENED", "ISSUE", updatedIssue.getIssueId(),
                "Reopened issue: " + request.getComment().trim());

        return IssueResponse.fromIssue(updatedIssue);
    }

    /**
     * Recommend technician for an issue (Department Head / Manager / Admin)
     */
    @Transactional
    public IssueResponse recommendTechnician(String id, AssignmentRequest request, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        User technician = userRepository.findById(request.getTechnicianId())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", request.getTechnicianId()));

        if (technician.getRole() != User.UserRole.TECHNICIAN) {
            throw new BadRequestException("Recommended user must be a technician");
        }

        issue.setRecommendedTechnicianId(technician.getId());
        issue.setRecommendedTechnicianName(technician.getName());
        Issue updated = issueRepository.save(issue);

        createHistoryEntry(
                updated.getId(),
                actor.getId(),
                actor.getName(),
                "ASSIGNMENT_RECOMMENDED",
                null,
                technician.getName(),
                request.getComment()
        );

        notifyManagersAndAdmins(actor.getId(), adminId ->
                notificationService.notifyStatusChanged(
                        adminId,
                        updated.getId(),
                        updated.getTitle(),
                        "RECOMMENDED: " + technician.getName()
                ));

        return IssueResponse.fromIssue(updated);
    }

    /**
     * Escalate an issue to Admins / Super Admins
     */
    @Transactional
    public IssueResponse escalateIssue(String id, String note, String userEmail) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", id));
        User actor = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (issue.getStatus() == Status.CLOSED || issue.getStatus() == Status.CANCELLED) {
            throw new BadRequestException("Cannot escalate a closed or cancelled issue");
        }

        issue.setEscalated(true);
        issue.setEscalatedAt(LocalDateTime.now());
        issue.setEscalationNote(note != null && !note.isBlank() ? note.trim() : "Escalated for urgent attention");

        Issue updated = issueRepository.save(issue);
        createHistoryEntry(
                updated.getId(),
                actor.getId(),
                actor.getName(),
                "ESCALATED",
                null,
                "ESCALATED",
                updated.getEscalationNote()
        );

        notifyManagersAndAdmins(actor.getId(), adminId ->
                notificationService.notifyStatusChanged(
                        adminId,
                        updated.getId(),
                        updated.getTitle(),
                        "ESCALATED"
                ));

        auditLogService.log(actor, "ISSUE_ESCALATED", "ISSUE", updated.getIssueId(),
                updated.getEscalationNote());

        return IssueResponse.fromIssue(updated);
    }

    /**
     * Get issues by combined filters
     */
    public Page<IssueResponse> getIssuesByFilters(
            Status status, Priority priority, String categoryId,
            String departmentId, String assignedTo, String reportedBy,
            Boolean slaBreached, Boolean escalated, String buildingId,
            LocalDate fromDate, LocalDate toDate, Pageable pageable) {

        List<Criteria> criteriaList = new ArrayList<>();
        if (status != null) {
            criteriaList.add(Criteria.where("status").is(status));
        }
        if (priority != null) {
            criteriaList.add(Criteria.where("priority").is(priority));
        }
        if (categoryId != null && !categoryId.isBlank()) {
            criteriaList.add(Criteria.where("categoryId").is(categoryId));
        }
        if (departmentId != null && !departmentId.isBlank()) {
            criteriaList.add(Criteria.where("departmentId").is(departmentId));
        }
        if (buildingId != null && !buildingId.isBlank()) {
            criteriaList.add(Criteria.where("buildingId").is(buildingId.trim()));
        }
        if (assignedTo != null && !assignedTo.isBlank()) {
            if ("unassigned".equalsIgnoreCase(assignedTo.trim())) {
                criteriaList.add(new Criteria().orOperator(
                        Criteria.where("assignedTo").is(null),
                        Criteria.where("assignedTo").is("")
                ));
            } else {
                criteriaList.add(Criteria.where("assignedTo").is(assignedTo.trim()));
            }
        }
        if (reportedBy != null && !reportedBy.isBlank()) {
            criteriaList.add(Criteria.where("reportedBy").is(reportedBy));
        }
        if (slaBreached != null) {
            if (Boolean.TRUE.equals(slaBreached)) {
                criteriaList.add(Criteria.where("slaBreached").is(true));
            } else {
                criteriaList.add(new Criteria().orOperator(
                        Criteria.where("slaBreached").is(false),
                        Criteria.where("slaBreached").is(null)
                ));
            }
        }
        if (escalated != null) {
            if (Boolean.TRUE.equals(escalated)) {
                criteriaList.add(Criteria.where("escalated").is(true));
            } else {
                criteriaList.add(new Criteria().orOperator(
                        Criteria.where("escalated").is(false),
                        Criteria.where("escalated").is(null)
                ));
            }
        }
        if (fromDate != null || toDate != null) {
            Criteria dateCriteria = Criteria.where("createdAt");
            if (fromDate != null) {
                dateCriteria = dateCriteria.gte(fromDate.atStartOfDay());
            }
            if (toDate != null) {
                dateCriteria = dateCriteria.lte(toDate.atTime(LocalTime.MAX));
            }
            criteriaList.add(dateCriteria);
        }

        return executePagedIssueQuery(criteriaList, pageable);
    }

    /**
     * Search issues with optional reporter/assignee scope
     */
    public Page<IssueResponse> searchIssues(String keyword, String reportedBy, String assignedTo, Pageable pageable) {
        List<Criteria> criteriaList = new ArrayList<>();
        if (keyword != null && !keyword.isBlank()) {
            String safePattern = Pattern.quote(keyword.trim());
            criteriaList.add(new Criteria().orOperator(
                    Criteria.where("title").regex(safePattern, "i"),
                    Criteria.where("description").regex(safePattern, "i"),
                    Criteria.where("issueId").regex(safePattern, "i")
            ));
        }
        if (reportedBy != null && !reportedBy.isBlank()) {
            criteriaList.add(Criteria.where("reportedBy").is(reportedBy));
        }
        if (assignedTo != null && !assignedTo.isBlank()) {
            if ("unassigned".equalsIgnoreCase(assignedTo.trim())) {
                criteriaList.add(new Criteria().orOperator(
                        Criteria.where("assignedTo").is(null),
                        Criteria.where("assignedTo").is("")
                ));
            } else {
                criteriaList.add(Criteria.where("assignedTo").is(assignedTo.trim()));
            }
        }

        return executePagedIssueQuery(criteriaList, pageable);
    }

    private Page<IssueResponse> executePagedIssueQuery(List<Criteria> criteriaList, Pageable pageable) {
        Query query = new Query();
        if (!criteriaList.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteriaList.toArray(new Criteria[0])));
        }
        long total = mongoTemplate.count(query, Issue.class);
        query.with(pageable);
        List<Issue> results = mongoTemplate.find(query, Issue.class);
        Page<Issue> page = PageableExecutionUtils.getPage(results, pageable, () -> total);
        return page.map(IssueResponse::fromIssue);
    }

    /**
     * Get issue comments
     */
    public List<CommentResponse> getIssueComments(String issueId) {
        // Verify issue exists
        issueRepository.findById(issueId)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", issueId));

        return commentRepository.findByIssueIdOrderByCreatedAtAsc(issueId)
                .stream()
                .map(CommentResponse::fromComment)
                .collect(Collectors.toList());
    }

    /**
     * Add comment to issue
     */
    @Transactional
    public CommentResponse addComment(String issueId, CommentRequest request, String userEmail) {
        Issue issue = issueRepository.findById(issueId)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", issueId));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Comment comment = Comment.builder()
                .issueId(issue.getId())
                .userId(user.getId())
                .userName(user.getName())
                .userRole(user.getRole().name())
                .message(request.getMessage())
                .build();

        Comment savedComment = commentRepository.save(comment);

        // Create history entry
        createHistoryEntry(issue.getId(), user.getId(), user.getName(),
                "COMMENT_ADDED", null, "Comment added", request.getMessage());

        // Notify reporter and assignee of new comment
        for (String recipientId : getNotificationRecipients(issue, user.getId())) {
            notificationService.notifyCommentAdded(recipientId, issue.getId(), issue.getTitle(), user.getName());
        }

        return CommentResponse.fromComment(savedComment);
    }

    /**
     * Get issue history
     */
    public List<IssueHistoryResponse> getIssueHistory(String issueId) {
        // Verify issue exists
        issueRepository.findById(issueId)
                .orElseThrow(() -> new ResourceNotFoundException("Issue", "id", issueId));

        return historyRepository.findByIssueIdOrderByTimestampDesc(issueId)
                .stream()
                .map(IssueHistoryResponse::fromHistory)
                .collect(Collectors.toList());
    }

    /**
     * Generate unique issue ID (ISS-2026-0001) atomically using counters collection
     */
    private String generateIssueId() {
        int year = Year.now().getValue();
        String counterKey = "issue_" + year;

        Query counterQuery = new Query(Criteria.where("_id").is(counterKey));
        Document existing = mongoTemplate.findOne(counterQuery, Document.class, "counters");
        if (existing == null) {
            mongoTemplate.upsert(counterQuery, new Update().setOnInsert("seq", issueRepository.count()), "counters");
        }

        Update incUpdate = new Update().inc("seq", 1);
        FindAndModifyOptions options = FindAndModifyOptions.options().returnNew(true).upsert(true);

        String candidate;
        do {
            Document updated = mongoTemplate.findAndModify(counterQuery, incUpdate, options, Document.class, "counters");
            long nextSeq = updated != null && updated.get("seq") instanceof Number
                    ? ((Number) updated.get("seq")).longValue()
                    : issueRepository.count() + 1;
            candidate = String.format("ISS-%d-%04d", year, nextSeq);
        } while (issueRepository.findByIssueId(candidate).isPresent());

        return candidate;
    }

    /**
     * Calculate SLA deadline based on priority
     */
    private LocalDateTime calculateSlaDeadline(Priority priority) {
        int hours = slaPolicyService.getResolutionHours(priority);
        return LocalDateTime.now().plusHours(hours);
    }

    /**
     * Validate status transition
     */
    private void validateStatusTransition(Status currentStatus, Status newStatus) {
        // Add business rules for valid status transitions
        if (currentStatus == Status.CLOSED && newStatus != Status.REOPENED) {
            throw new BadRequestException("Closed issue can only be reopened");
        }
    }

    /**
     * Create history entry
     */
    private void createHistoryEntry(String issueId, String userId, String userName,
                                   String action, String oldValue, String newValue, String comment) {
        IssueHistory history = IssueHistory.builder()
                .issueId(issueId)
                .changedBy(userId)
                .changedByName(userName)
                .action(action)
                .oldValue(oldValue)
                .newValue(newValue)
                .comment(comment)
                .build();

        historyRepository.save(history);
    }

    private Set<String> getNotificationRecipients(Issue issue, String actorUserId) {
        Set<String> recipients = new LinkedHashSet<>();
        if (issue.getReportedBy() != null && !issue.getReportedBy().equals(actorUserId)) {
            recipients.add(issue.getReportedBy());
        }
        if (issue.getAssignedTo() != null && !issue.getAssignedTo().equals(actorUserId)) {
            recipients.add(issue.getAssignedTo());
        }
        return recipients;
    }

    private boolean isSupervisor(User user) {
        return user.getRole() == User.UserRole.DEPARTMENT_HEAD
                || user.getRole() == User.UserRole.MANAGER
                || user.getRole() == User.UserRole.ADMIN
                || user.getRole() == User.UserRole.SUPER_ADMIN;
    }

    private void notifyManagersAndAdmins(String actorUserId, Consumer<String> notifier) {
        Stream.of(
                userRepository.findByRoleAndIsActive(User.UserRole.MANAGER, true).stream(),
                userRepository.findByRoleAndIsActive(User.UserRole.ADMIN, true).stream(),
                userRepository.findByRoleAndIsActive(User.UserRole.SUPER_ADMIN, true).stream()
        )
        .flatMap(s -> s)
        .map(User::getId)
        .filter(id -> !id.equals(actorUserId))
        .distinct()
        .forEach(notifier);
    }

    /**
     * Get total count of all issues
     * @return total number of issues
     */
    public long getTotalIssuesCount() {
        return issueRepository.count();
    }

    /**
     * Get count of resolved issues (RESOLVED or CLOSED status)
     * @return number of resolved issues
     */
    public long getResolvedIssuesCount() {
        return issueRepository.countByStatusIn(List.of(Status.RESOLVED, Status.CLOSED));
    }
}
