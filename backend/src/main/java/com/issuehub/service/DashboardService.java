package com.issuehub.service;

import com.issuehub.dto.DashboardStatsResponse;
import com.issuehub.dto.DashboardStatsResponse.*;
import com.issuehub.exception.ResourceNotFoundException;
import com.issuehub.model.Issue;
import com.issuehub.model.User;
import com.issuehub.repository.BuildingRepository;
import com.issuehub.repository.DepartmentRepository;
import com.issuehub.repository.IssueRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.*;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

import static org.springframework.data.mongodb.core.aggregation.Aggregation.*;

/**
 * Dashboard Service
 * Provides analytics and statistics using MongoDB aggregation
 */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private final IssueRepository issueRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final BuildingRepository buildingRepository;
    private final MongoTemplate mongoTemplate;

    /**
     * Get employee dashboard statistics
     */
    public DashboardStatsResponse getEmployeeDashboard(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        long myTotalIssues = issueRepository.countByReportedBy(user.getId());
        long myOpenIssues = countIssuesByReporterAndStatus(user.getId(), 
                Arrays.asList(Issue.Status.REPORTED, Issue.Status.UNDER_REVIEW, 
                             Issue.Status.ASSIGNED, Issue.Status.IN_PROGRESS, Issue.Status.REOPENED));
        long myInProgress = countIssuesByReporterAndStatus(user.getId(), 
                Collections.singletonList(Issue.Status.IN_PROGRESS));
        long myResolved = countIssuesByReporterAndStatus(user.getId(), 
                Collections.singletonList(Issue.Status.RESOLVED));
        long myClosed = countIssuesByReporterAndStatus(user.getId(), 
                Collections.singletonList(Issue.Status.CLOSED));

        // Get issues by status and priority for the employee
        List<Issue> userIssues = issueRepository.findByReportedBy(user.getId());
        List<StatusStats> statusStats = getIssuesByStatusForUser(userIssues);
        List<PriorityStats> priorityStats = getIssuesByPriorityForList(userIssues);
        long slaBreached = userIssues.stream()
                .filter(issue -> Boolean.TRUE.equals(issue.getSlaBreached()))
                .count();

        return DashboardStatsResponse.builder()
                .totalIssues(myTotalIssues)
                .myIssues(myTotalIssues)
                .openIssues(myOpenIssues)
                .inProgressIssues(myInProgress)
                .resolvedIssues(myResolved)
                .closedIssues(myClosed)
                .slaBreachedIssues(slaBreached)
                .issuesByStatus(statusStats)
                .issuesByPriority(priorityStats)
                .build();
    }

    /**
     * Get manager dashboard statistics
     */
    public DashboardStatsResponse getManagerDashboard() {
        return getManagerDashboard(7);
    }

    /**
     * Get manager dashboard statistics for a configurable trend window
     */
    public DashboardStatsResponse getManagerDashboard(int days) {
        int trendDays = Math.max(1, Math.min(days, 365));
        long totalIssues = issueRepository.count();
        long openIssues = countIssuesByStatuses(Arrays.asList(
                Issue.Status.REPORTED, Issue.Status.UNDER_REVIEW, Issue.Status.ASSIGNED));
        long inProgress = issueRepository.countByStatus(Issue.Status.IN_PROGRESS);
        long resolved = issueRepository.countByStatus(Issue.Status.RESOLVED);
        long closed = issueRepository.countByStatus(Issue.Status.CLOSED);
        long highPriority = issueRepository.countByPriority(Issue.Priority.HIGH);
        long criticalPriority = issueRepository.countByPriority(Issue.Priority.CRITICAL);
        long pendingAssignment = issueRepository.countByStatus(Issue.Status.REPORTED);
        
        // SLA breached issues
        List<Issue> allIssues = issueRepository.findAll();
        long slaBreached = allIssues.stream()
                .filter(issue -> Boolean.TRUE.equals(issue.getSlaBreached()))
                .count();

        // Calculate average resolution time
        Double avgResolutionTime = calculateAverageResolutionTime();
        Double slaCompliance = calculateSlaCompliance();

        // Get statistics for charts
        List<CategoryStats> categoryStats = getIssuesByCategory();
        List<StatusStats> statusStats = getIssuesByStatus();
        List<PriorityStats> priorityStats = getIssuesByPriority();
        List<TrendStats> trendStats = getIssuesTrend(trendDays);
        List<TechnicianPerformance> techPerformance = getTechnicianPerformance();

        return DashboardStatsResponse.builder()
                .totalIssues(totalIssues)
                .openIssues(openIssues)
                .inProgressIssues(inProgress)
                .resolvedIssues(resolved)
                .closedIssues(closed)
                .highPriorityIssues(highPriority)
                .criticalPriorityIssues(criticalPriority)
                .pendingAssignment(pendingAssignment)
                .slaBreachedIssues(slaBreached)
                .averageResolutionTimeHours(avgResolutionTime)
                .slaCompliancePercentage(slaCompliance)
                .issuesByCategory(categoryStats)
                .issuesByStatus(statusStats)
                .issuesByPriority(priorityStats)
                .issuesTrend(trendStats)
                .technicianPerformance(techPerformance)
                .build();
    }

    /**
     * Get technician dashboard statistics
     */
    public DashboardStatsResponse getTechnicianDashboard(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        long assignedIssues = issueRepository.countByAssignedTo(user.getId());
        long pending = countIssuesByTechnicianAndStatus(user.getId(), 
                Collections.singletonList(Issue.Status.ASSIGNED));
        long inProgress = countIssuesByTechnicianAndStatus(user.getId(), 
                Collections.singletonList(Issue.Status.IN_PROGRESS));
        long resolved = countIssuesByTechnicianAndStatus(user.getId(), 
                Collections.singletonList(Issue.Status.RESOLVED));
        long completed = countIssuesByTechnicianAndStatus(user.getId(), 
                Arrays.asList(Issue.Status.RESOLVED, Issue.Status.CLOSED));

        // Calculate technician-specific metrics
        Double avgResolutionTime = calculateAverageResolutionTimeForTechnician(user.getId());
        Double slaCompliance = calculateSlaComplianceForTechnician(user.getId());

        // Get issues by priority for the technician
        List<PriorityStats> priorityStats = getIssuesByPriorityForTechnician(user.getId());

        return DashboardStatsResponse.builder()
                .totalIssues(assignedIssues)
                .assignedToMe(assignedIssues)
                .openIssues(pending)
                .inProgressIssues(inProgress)
                .resolvedIssues(resolved)
                .closedIssues(completed)
                .averageResolutionTimeHours(avgResolutionTime)
                .slaCompliancePercentage(slaCompliance)
                .issuesByPriority(priorityStats)
                .build();
    }

    /**
     * Get department head dashboard statistics (scoped to user's department if set)
     */
    public DashboardStatsResponse getDepartmentDashboard(String userEmail) {
        User head = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        List<Issue> allIssues = issueRepository.findAll();
        List<Issue> deptIssues = allIssues.stream()
                .filter(issue -> matchesUserDepartment(head, issue))
                .collect(Collectors.toList());

        long total = deptIssues.size();
        long open = deptIssues.stream().filter(i ->
                i.getStatus() == Issue.Status.REPORTED
                        || i.getStatus() == Issue.Status.UNDER_REVIEW
                        || i.getStatus() == Issue.Status.ASSIGNED
                        || i.getStatus() == Issue.Status.REOPENED).count();
        long inProgress = deptIssues.stream().filter(i -> i.getStatus() == Issue.Status.IN_PROGRESS).count();
        long resolved = deptIssues.stream().filter(i -> i.getStatus() == Issue.Status.RESOLVED).count();
        long closed = deptIssues.stream().filter(i -> i.getStatus() == Issue.Status.CLOSED).count();
        long pendingAssignment = deptIssues.stream().filter(i -> i.getAssignedTo() == null
                && i.getStatus() != Issue.Status.CLOSED && i.getStatus() != Issue.Status.CANCELLED).count();
        long slaBreached = deptIssues.stream().filter(i -> Boolean.TRUE.equals(i.getSlaBreached())).count();
        long escalated = deptIssues.stream().filter(i -> Boolean.TRUE.equals(i.getEscalated())).count();
        long compliant = deptIssues.stream().filter(i -> !Boolean.TRUE.equals(i.getSlaBreached())).count();

        Map<String, Long> statusMap = deptIssues.stream()
                .collect(Collectors.groupingBy(i -> i.getStatus().name(), Collectors.counting()));
        List<StatusStats> statusStats = statusMap.entrySet().stream()
                .map(e -> StatusStats.builder()
                        .status(e.getKey())
                        .count(e.getValue())
                        .percentage(total > 0 ? (e.getValue().doubleValue() / total * 100) : 0.0)
                        .build())
                .sorted(Comparator.comparing(StatusStats::getCount).reversed())
                .collect(Collectors.toList());

        List<PriorityStats> priorityStats = getIssuesByPriorityForList(deptIssues);

        return DashboardStatsResponse.builder()
                .totalIssues(total)
                .openIssues(open)
                .inProgressIssues(inProgress)
                .resolvedIssues(resolved)
                .closedIssues(closed)
                .pendingAssignment(pendingAssignment)
                .slaBreachedIssues(slaBreached)
                .escalatedIssues(escalated)
                .slaCompliancePercentage(total > 0 ? Math.round(((double) compliant / total * 100) * 100.0) / 100.0 : 100.0)
                .issuesByStatus(statusStats)
                .issuesByPriority(priorityStats)
                .technicianPerformance(getTechnicianPerformance())
                .build();
    }

    /**
     * Get Super Admin system-wide dashboard statistics
     */
    public DashboardStatsResponse getSuperAdminDashboard(int days) {
        DashboardStatsResponse base = getManagerDashboard(days);
        List<User> allUsers = userRepository.findAll();
        long activeUsers = allUsers.stream().filter(u -> Boolean.TRUE.equals(u.getIsActive())).count();
        Map<String, Long> roleCounts = allUsers.stream()
                .filter(u -> u.getRole() != null)
                .collect(Collectors.groupingBy(u -> u.getRole().name(), Collectors.counting()));
        long escalated = issueRepository.findAll().stream()
                .filter(i -> Boolean.TRUE.equals(i.getEscalated()))
                .count();

        base.setTotalUsers((long) allUsers.size());
        base.setActiveUsers(activeUsers);
        base.setTotalDepartments(departmentRepository.count());
        base.setTotalBuildings(buildingRepository.count());
        base.setEscalatedIssues(escalated);
        base.setUsersByRole(roleCounts);
        return base;
    }

    private boolean matchesUserDepartment(User user, Issue issue) {
        if (user.getDepartmentId() != null && !user.getDepartmentId().isBlank()) {
            if (user.getDepartmentId().equals(issue.getDepartmentId())) {
                return true;
            }
        }
        if (user.getDepartment() != null && !user.getDepartment().isBlank()) {
            return user.getDepartment().equalsIgnoreCase(issue.getDepartmentName());
        }
        return true; // If head has no specific department set, show campus-wide overview
    }

    /**
     * Get issues grouped by category
     */
    private List<CategoryStats> getIssuesByCategory() {
        GroupOperation groupByCategory = group("categoryName").count().as("count");
        ProjectionOperation project = project("count")
                .and("_id").as("categoryName");
        SortOperation sort = sort(Sort.Direction.DESC, "count");

        Aggregation aggregation = newAggregation(groupByCategory, project, sort);
        
        List<Map> results = mongoTemplate.aggregate(aggregation, "issues", Map.class)
                .getMappedResults();

        long total = issueRepository.count();

        return results.stream()
                .map(map -> CategoryStats.builder()
                        .categoryName((String) map.get("categoryName"))
                        .count(((Number) map.get("count")).longValue())
                        .percentage(total > 0 ? (((Number) map.get("count")).doubleValue() / total * 100) : 0.0)
                        .build())
                .collect(Collectors.toList());
    }

    /**
     * Get issues grouped by status
     */
    private List<StatusStats> getIssuesByStatus() {
        GroupOperation groupByStatus = group("status").count().as("count");
        ProjectionOperation project = project("count")
                .and("_id").as("status");
        SortOperation sort = sort(Sort.Direction.DESC, "count");

        Aggregation aggregation = newAggregation(groupByStatus, project, sort);
        
        List<Map> results = mongoTemplate.aggregate(aggregation, "issues", Map.class)
                .getMappedResults();

        long total = issueRepository.count();

        return results.stream()
                .map(map -> StatusStats.builder()
                        .status((String) map.get("status"))
                        .count(((Number) map.get("count")).longValue())
                        .percentage(total > 0 ? (((Number) map.get("count")).doubleValue() / total * 100) : 0.0)
                        .build())
                .collect(Collectors.toList());
    }

    /**
     * Get issues grouped by priority
     */
    private List<PriorityStats> getIssuesByPriority() {
        GroupOperation groupByPriority = group("priority").count().as("count");
        ProjectionOperation project = project("count")
                .and("_id").as("priority");
        SortOperation sort = sort(Sort.Direction.DESC, "count");

        Aggregation aggregation = newAggregation(groupByPriority, project, sort);
        
        List<Map> results = mongoTemplate.aggregate(aggregation, "issues", Map.class)
                .getMappedResults();

        long total = issueRepository.count();

        return results.stream()
                .map(map -> PriorityStats.builder()
                        .priority((String) map.get("priority"))
                        .count(((Number) map.get("count")).longValue())
                        .percentage(total > 0 ? (((Number) map.get("count")).doubleValue() / total * 100) : 0.0)
                        .build())
                .collect(Collectors.toList());
    }

    /**
     * Get issues trend over time
     */
    private List<TrendStats> getIssuesTrend(int days) {
        LocalDate endDate = LocalDate.now();
        LocalDate startDate = endDate.minusDays(days - 1);
        
        List<TrendStats> trendStats = new ArrayList<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");

        for (LocalDate date = startDate; !date.isAfter(endDate); date = date.plusDays(1)) {
            LocalDateTime dayStart = date.atStartOfDay();
            LocalDateTime dayEnd = date.plusDays(1).atStartOfDay();

            long created = issueRepository.findByCreatedAtBetween(dayStart, dayEnd).size();
            
            // Count resolved issues
            long resolved = issueRepository.findAll().stream()
                    .filter(issue -> issue.getResolvedAt() != null &&
                            !issue.getResolvedAt().isBefore(dayStart) &&
                            issue.getResolvedAt().isBefore(dayEnd))
                    .count();

            // Count closed issues
            long closed = issueRepository.findAll().stream()
                    .filter(issue -> issue.getClosedAt() != null &&
                            !issue.getClosedAt().isBefore(dayStart) &&
                            issue.getClosedAt().isBefore(dayEnd))
                    .count();

            trendStats.add(TrendStats.builder()
                    .date(date.format(formatter))
                    .created(created)
                    .resolved(resolved)
                    .closed(closed)
                    .build());
        }

        return trendStats;
    }

    /**
     * Get technician performance statistics
     */
    private List<TechnicianPerformance> getTechnicianPerformance() {
        List<User> technicians = userRepository.findByRole(User.UserRole.TECHNICIAN);
        
        return technicians.stream()
                .map(tech -> {
                    long assigned = issueRepository.countByAssignedTo(tech.getId());
                    long resolved = countIssuesByTechnicianAndStatus(tech.getId(), 
                            Collections.singletonList(Issue.Status.RESOLVED));
                    long inProgress = countIssuesByTechnicianAndStatus(tech.getId(), 
                            Collections.singletonList(Issue.Status.IN_PROGRESS));
                    
                    Double avgResolution = calculateAverageResolutionTimeForTechnician(tech.getId());
                    Double slaCompliance = calculateSlaComplianceForTechnician(tech.getId());

                    return TechnicianPerformance.builder()
                            .technicianId(tech.getId())
                            .technicianName(tech.getName())
                            .assignedIssues(assigned)
                            .resolvedIssues(resolved)
                            .inProgressIssues(inProgress)
                            .averageResolutionTimeHours(avgResolution)
                            .slaCompliancePercentage(slaCompliance)
                            .build();
                })
                .sorted(Comparator.comparing(TechnicianPerformance::getResolvedIssues).reversed())
                .collect(Collectors.toList());
    }

    /**
     * Calculate average resolution time (in hours)
     */
    private Double calculateAverageResolutionTime() {
        List<Issue> resolvedIssues = issueRepository.findByStatus(Issue.Status.RESOLVED);
        
        if (resolvedIssues.isEmpty()) {
            return 0.0;
        }

        double totalHours = resolvedIssues.stream()
                .filter(issue -> issue.getResolvedAt() != null)
                .mapToDouble(issue -> {
                    Duration duration = Duration.between(issue.getCreatedAt(), issue.getResolvedAt());
                    return duration.toHours();
                })
                .average()
                .orElse(0.0);

        return Math.round(totalHours * 100.0) / 100.0;
    }

    /**
     * Calculate average resolution time for a specific technician
     */
    private Double calculateAverageResolutionTimeForTechnician(String technicianId) {
        List<Issue> resolvedIssues = issueRepository.findByStatusAndAssignedTo(
                Issue.Status.RESOLVED, technicianId);
        
        if (resolvedIssues.isEmpty()) {
            return 0.0;
        }

        double totalHours = resolvedIssues.stream()
                .filter(issue -> issue.getResolvedAt() != null)
                .mapToDouble(issue -> {
                    Duration duration = Duration.between(issue.getCreatedAt(), issue.getResolvedAt());
                    return duration.toHours();
                })
                .average()
                .orElse(0.0);

        return Math.round(totalHours * 100.0) / 100.0;
    }

    /**
     * Calculate SLA compliance percentage
     */
    private Double calculateSlaCompliance() {
        List<Issue> allIssues = issueRepository.findAll();
        
        if (allIssues.isEmpty()) {
            return 100.0;
        }

        long compliantIssues = allIssues.stream()
                .filter(issue -> !Boolean.TRUE.equals(issue.getSlaBreached()))
                .count();

        double percentage = (double) compliantIssues / allIssues.size() * 100;
        return Math.round(percentage * 100.0) / 100.0;
    }

    /**
     * Calculate SLA compliance for a specific technician
     */
    private Double calculateSlaComplianceForTechnician(String technicianId) {
        List<Issue> techIssues = issueRepository.findByAssignedTo(technicianId);
        
        if (techIssues.isEmpty()) {
            return 100.0;
        }

        long compliantIssues = techIssues.stream()
                .filter(issue -> !Boolean.TRUE.equals(issue.getSlaBreached()))
                .count();

        double percentage = (double) compliantIssues / techIssues.size() * 100;
        return Math.round(percentage * 100.0) / 100.0;
    }

    // Helper methods
    
    private long countIssuesByStatuses(List<Issue.Status> statuses) {
        return statuses.stream()
                .mapToLong(issueRepository::countByStatus)
                .sum();
    }

    private long countIssuesByReporterAndStatus(String userId, List<Issue.Status> statuses) {
        return issueRepository.findByReportedBy(userId).stream()
                .filter(issue -> statuses.contains(issue.getStatus()))
                .count();
    }

    private long countIssuesByTechnicianAndStatus(String technicianId, List<Issue.Status> statuses) {
        return issueRepository.findByAssignedTo(technicianId).stream()
                .filter(issue -> statuses.contains(issue.getStatus()))
                .count();
    }

    private List<StatusStats> getIssuesByStatusForUser(List<Issue> userIssues) {
        long total = userIssues.size();

        Map<Issue.Status, Long> statusCounts = userIssues.stream()
                .collect(Collectors.groupingBy(Issue::getStatus, Collectors.counting()));

        return statusCounts.entrySet().stream()
                .map(entry -> StatusStats.builder()
                        .status(entry.getKey().name())
                        .count(entry.getValue())
                        .percentage(total > 0 ? (entry.getValue().doubleValue() / total * 100) : 0.0)
                        .build())
                .sorted(Comparator.comparing(StatusStats::getCount).reversed())
                .collect(Collectors.toList());
    }

    private List<PriorityStats> getIssuesByPriorityForTechnician(String technicianId) {
        return getIssuesByPriorityForList(issueRepository.findByAssignedTo(technicianId));
    }

    private List<PriorityStats> getIssuesByPriorityForList(List<Issue> issues) {
        long total = issues.size();

        Map<Issue.Priority, Long> priorityCounts = issues.stream()
                .filter(issue -> issue.getPriority() != null)
                .collect(Collectors.groupingBy(Issue::getPriority, Collectors.counting()));

        return priorityCounts.entrySet().stream()
                .map(entry -> PriorityStats.builder()
                        .priority(entry.getKey().name())
                        .count(entry.getValue())
                        .percentage(total > 0 ? (entry.getValue().doubleValue() / total * 100) : 0.0)
                        .build())
                .sorted(Comparator.comparing(PriorityStats::getCount).reversed())
                .collect(Collectors.toList());
    }
}
