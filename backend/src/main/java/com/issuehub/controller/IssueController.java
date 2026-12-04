package com.issuehub.controller;

import com.issuehub.dto.*;
import com.issuehub.model.Issue.Priority;
import com.issuehub.model.Issue.Status;
import com.issuehub.service.IssueService;
import com.issuehub.util.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Issue Controller
 * REST API for issue management
 */
@RestController
@RequestMapping("/api/issues")
@RequiredArgsConstructor
public class IssueController {

    private final IssueService issueService;

    /**
     * Create new issue
     * POST /api/issues
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('STUDENT', 'FACULTY', 'EMPLOYEE', 'DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> createIssue(
            @Valid @RequestBody IssueRequest request,
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        IssueResponse issue = issueService.createIssue(request, userEmail);
        
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Issue created successfully", issue));
    }

    /**
     * Get all issues with pagination and filters
     * GET /api/issues
     */
    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Page<IssueResponse>>> getAllIssues(
            @RequestParam(required = false) Status status,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String departmentId,
            @RequestParam(required = false) String assignedTo,
            @RequestParam(required = false) String reportedBy,
            @RequestParam(required = false) Boolean slaBreached,
            @RequestParam(required = false) Boolean escalated,
            @RequestParam(required = false) String buildingId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") String sortDir) {
        
        Sort.Direction direction = sortDir.equalsIgnoreCase("ASC") ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));
        
        Page<IssueResponse> issues = issueService.getIssuesByFilters(
                status, priority, categoryId, departmentId, assignedTo, reportedBy,
                slaBreached, escalated, buildingId, fromDate, toDate, pageable);
        
        return ResponseEntity.ok(
                ApiResponse.success("Issues retrieved successfully", issues)
        );
    }

    /**
     * Search issues
     * GET /api/issues/search
     */
    @GetMapping("/search")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Page<IssueResponse>>> searchIssues(
            @RequestParam String keyword,
            @RequestParam(required = false) String reportedBy,
            @RequestParam(required = false) String assignedTo,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<IssueResponse> issues = issueService.searchIssues(keyword, reportedBy, assignedTo, pageable);
        
        return ResponseEntity.ok(
                ApiResponse.success("Search results retrieved", issues)
        );
    }

    /**
     * Get issue by ID
     * GET /api/issues/{id}
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<IssueResponse>> getIssueById(@PathVariable String id) {
        IssueResponse issue = issueService.getIssueById(id);
        return ResponseEntity.ok(
                ApiResponse.success("Issue retrieved successfully", issue)
        );
    }

    /**
     * Update issue
     * PUT /api/issues/{id}
     */
    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('STUDENT', 'FACULTY', 'EMPLOYEE', 'DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> updateIssue(
            @PathVariable String id,
            @Valid @RequestBody IssueRequest request,
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        IssueResponse issue = issueService.updateIssue(id, request, userEmail);
        
        return ResponseEntity.ok(
                ApiResponse.success("Issue updated successfully", issue)
        );
    }

    /**
     * Delete issue
     * DELETE /api/issues/{id}
     */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Object>> deleteIssue(@PathVariable String id) {
        issueService.deleteIssue(id);
        return ResponseEntity.ok(
                ApiResponse.success("Issue deleted successfully")
        );
    }

    /**
     * Update issue status
     * PATCH /api/issues/{id}/status
     */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'TECHNICIAN', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> updateStatus(
            @PathVariable String id,
            @Valid @RequestBody StatusUpdateRequest request,
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        IssueResponse issue = issueService.updateStatus(id, request, userEmail);
        
        return ResponseEntity.ok(
                ApiResponse.success("Status updated successfully", issue)
        );
    }

    /**
     * Update issue priority
     * PATCH /api/issues/{id}/priority
     */
    @PatchMapping("/{id}/priority")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> updatePriority(
            @PathVariable String id,
            @Valid @RequestBody PriorityUpdateRequest request,
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        IssueResponse issue = issueService.updatePriority(id, request, userEmail);
        
        return ResponseEntity.ok(
                ApiResponse.success("Priority updated successfully", issue)
        );
    }

    /**
     * Assign issue to technician
     * PATCH /api/issues/{id}/assign
     */
    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> assignIssue(
            @PathVariable String id,
            @Valid @RequestBody AssignmentRequest request,
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        IssueResponse issue = issueService.assignIssue(id, request, userEmail);
        
        return ResponseEntity.ok(
                ApiResponse.success("Issue assigned successfully", issue)
        );
    }

    /**
     * Recommend technician (Department Head / Manager / Admin)
     * PATCH /api/issues/{id}/recommend
     */
    @PatchMapping("/{id}/recommend")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> recommendTechnician(
            @PathVariable String id,
            @Valid @RequestBody AssignmentRequest request,
            Authentication authentication) {
        IssueResponse issue = issueService.recommendTechnician(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Technician recommendation recorded", issue)
        );
    }

    /**
     * Escalate issue (Department Head / Manager / Admin)
     * PATCH /api/issues/{id}/escalate
     */
    @PatchMapping("/{id}/escalate")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> escalateIssue(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> payload,
            Authentication authentication) {
        String note = payload != null ? payload.get("note") : null;
        IssueResponse issue = issueService.escalateIssue(id, note, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Issue escalated successfully", issue)
        );
    }

    /**
     * Review (approve or reject) an issue
     * PATCH /api/issues/{id}/review
     */
    @PatchMapping("/{id}/review")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> reviewIssue(
            @PathVariable String id,
            @Valid @RequestBody ReviewRequest request,
            Authentication authentication) {

        IssueResponse issue = issueService.reviewIssue(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success(
                        Boolean.TRUE.equals(request.getApproved())
                                ? "Issue approved for resolution"
                                : "Issue rejected",
                        issue
                )
        );
    }

    /**
     * Technician accepts or rejects an assignment
     * PATCH /api/issues/{id}/assignment-response
     */
    @PatchMapping("/{id}/assignment-response")
    @PreAuthorize("hasAnyRole('TECHNICIAN', 'DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> respondToAssignment(
            @PathVariable String id,
            @Valid @RequestBody AssignmentResponseRequest request,
            Authentication authentication) {

        IssueResponse issue = issueService.respondToAssignment(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success(
                        Boolean.TRUE.equals(request.getAccepted())
                                ? "Assignment accepted"
                                : "Assignment rejected",
                        issue
                )
        );
    }

    /**
     * Submit structured resolution & work photos
     * POST /api/issues/{id}/resolve
     */
    @PostMapping("/{id}/resolve")
    @PreAuthorize("hasAnyRole('TECHNICIAN', 'DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> submitResolution(
            @PathVariable String id,
            @Valid @RequestBody ResolutionRequest request,
            Authentication authentication) {

        IssueResponse issue = issueService.submitResolution(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Resolution submitted successfully", issue)
        );
    }

    /**
     * Confirm resolution & close issue (reporter or manager/admin)
     * POST /api/issues/{id}/confirm-resolution
     */
    @PostMapping("/{id}/confirm-resolution")
    @PreAuthorize("hasAnyRole('STUDENT', 'FACULTY', 'EMPLOYEE', 'DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> confirmResolution(
            @PathVariable String id,
            @Valid @RequestBody(required = false) ResolutionConfirmRequest request,
            Authentication authentication) {

        IssueResponse issue = issueService.confirmResolution(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Resolution confirmed and issue closed", issue)
        );
    }

    /**
     * Reopen a resolved or closed issue (reporter or manager/admin)
     * POST /api/issues/{id}/reopen
     */
    @PostMapping("/{id}/reopen")
    @PreAuthorize("hasAnyRole('STUDENT', 'FACULTY', 'EMPLOYEE', 'DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<IssueResponse>> reopenIssue(
            @PathVariable String id,
            @Valid @RequestBody ResolutionConfirmRequest request,
            Authentication authentication) {

        IssueResponse issue = issueService.reopenIssue(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Issue reopened successfully", issue)
        );
    }

    /**
     * Get issue comments
     * GET /api/issues/{id}/comments
     */
    @GetMapping("/{id}/comments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<CommentResponse>>> getComments(@PathVariable String id) {
        List<CommentResponse> comments = issueService.getIssueComments(id);
        return ResponseEntity.ok(
                ApiResponse.success("Comments retrieved successfully", comments)
        );
    }

    /**
     * Add comment to issue
     * POST /api/issues/{id}/comments
     */
    @PostMapping("/{id}/comments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<CommentResponse>> addComment(
            @PathVariable String id,
            @Valid @RequestBody CommentRequest request,
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        CommentResponse comment = issueService.addComment(id, request, userEmail);
        
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Comment added successfully", comment));
    }

    /**
     * Get issue history
     * GET /api/issues/{id}/history
     */
    @GetMapping("/{id}/history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<IssueHistoryResponse>>> getHistory(@PathVariable String id) {
        List<IssueHistoryResponse> history = issueService.getIssueHistory(id);
        return ResponseEntity.ok(
                ApiResponse.success("History retrieved successfully", history)
        );
    }
}
