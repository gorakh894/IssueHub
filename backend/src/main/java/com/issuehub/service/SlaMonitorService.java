package com.issuehub.service;

import com.issuehub.model.Issue;
import com.issuehub.model.Issue.Status;
import com.issuehub.model.IssueHistory;
import com.issuehub.model.Notification.NotificationType;
import com.issuehub.model.SlaPolicy;
import com.issuehub.model.User;
import com.issuehub.repository.IssueHistoryRepository;
import com.issuehub.repository.IssueRepository;
import com.issuehub.repository.SlaPolicyRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Slf4j
public class SlaMonitorService {

    private static final Set<Status> TERMINAL_STATUSES = Set.of(
            Status.RESOLVED, Status.CLOSED, Status.CANCELLED
    );

    private final IssueRepository issueRepository;
    private final SlaPolicyRepository slaPolicyRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final IssueHistoryRepository historyRepository;
    private final SystemSettingsService systemSettingsService;
    private final AuditLogService auditLogService;

    @Scheduled(fixedDelay = 300000, initialDelay = 60000)
    public void scheduledSlaSweep() {
        try {
            if (!Boolean.TRUE.equals(systemSettingsService.getSettings().getSlaMonitoringEnabled())) {
                return;
            }
            Map<String, Object> summary = runSlaCheck();
            int breached = (int) summary.getOrDefault("breachedNow", 0);
            int warned = (int) summary.getOrDefault("warnedNow", 0);
            if (breached > 0 || warned > 0) {
                log.info("SLA Monitor sweep: {}", summary);
            }
        } catch (Exception e) {
            log.warn("SLA monitor sweep skipped due to error: {}", e.getMessage());
        }
    }

    public Map<String, Object> runSlaCheck() {
        LocalDateTime now = LocalDateTime.now();
        List<Issue> activeIssues = issueRepository.findAll().stream()
                .filter(i -> i.getStatus() != null && !TERMINAL_STATUSES.contains(i.getStatus()))
                .filter(i -> i.getSlaDeadline() != null)
                .toList();

        Map<Issue.Priority, SlaPolicy> policyMap = new EnumMap<>(Issue.Priority.class);
        slaPolicyRepository.findAll().forEach(p -> {
            if (p.getPriority() != null) {
                policyMap.put(p.getPriority(), p);
            }
        });

        int breachedNow = 0;
        int warnedNow = 0;
        int autoEscalated = 0;

        for (Issue issue : activeIssues) {
            SlaPolicy policy = issue.getPriority() != null ? policyMap.get(issue.getPriority()) : null;
            int warningThreshold = policy != null && policy.getWarningThresholdPercent() != null
                    ? policy.getWarningThresholdPercent()
                    : 80;
            boolean autoEscalate = policy != null && Boolean.TRUE.equals(policy.getAutoEscalateOnBreach());

            boolean modified = false;

            if (now.isAfter(issue.getSlaDeadline())) {
                if (!Boolean.TRUE.equals(issue.getSlaBreached())) {
                    issue.setSlaBreached(true);
                    modified = true;
                    breachedNow++;
                }

                if (!Boolean.TRUE.equals(issue.getSlaBreachNotified())) {
                    notifyStakeholders(
                            issue,
                            "SLA Breached",
                            String.format("Issue '%s' (%s) has breached its SLA deadline.", issue.getTitle(), issue.getIssueId()),
                            NotificationType.SLA_BREACHED
                    );
                    issue.setSlaBreachNotified(true);
                    modified = true;
                    auditLogService.logSystem(
                            "SLA_BREACHED",
                            "ISSUE",
                            issue.getId(),
                            String.format("SLA breached for %s (%s)", issue.getIssueId(), issue.getTitle())
                    );
                }

                if (autoEscalate && !Boolean.TRUE.equals(issue.getEscalated())) {
                    issue.setEscalated(true);
                    issue.setEscalatedAt(now);
                    issue.setEscalationNote("Auto-escalated by SLA Monitor due to deadline breach");
                    modified = true;
                    autoEscalated++;

                    historyRepository.save(IssueHistory.builder()
                            .issueId(issue.getId())
                            .changedBy("SYSTEM")
                            .changedByName("SLA Monitor")
                            .action("AUTO_ESCALATED")
                            .newValue("ESCALATED")
                            .comment(issue.getEscalationNote())
                            .build());
                }
            } else if (issue.getCreatedAt() != null && !Boolean.TRUE.equals(issue.getSlaWarningNotified())) {
                long totalSeconds = Duration.between(issue.getCreatedAt(), issue.getSlaDeadline()).getSeconds();
                long elapsedSeconds = Duration.between(issue.getCreatedAt(), now).getSeconds();
                if (totalSeconds > 0 && ((double) elapsedSeconds / totalSeconds) * 100.0 >= warningThreshold) {
                    notifyStakeholders(
                            issue,
                            "SLA Breach Warning",
                            String.format("Issue '%s' (%s) has reached %d%% of its SLA window.",
                                    issue.getTitle(), issue.getIssueId(), warningThreshold),
                            NotificationType.SLA_BREACH_WARNING
                    );
                    issue.setSlaWarningNotified(true);
                    modified = true;
                    warnedNow++;
                }
            }

            if (modified) {
                issueRepository.save(issue);
            }
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("checkedIssues", activeIssues.size());
        result.put("breachedNow", breachedNow);
        result.put("warnedNow", warnedNow);
        result.put("autoEscalated", autoEscalated);
        result.put("checkedAt", now);
        return result;
    }

    private void notifyStakeholders(Issue issue, String title, String message, NotificationType type) {
        Set<String> recipients = new LinkedHashSet<>();
        if (issue.getAssignedTo() != null) {
            recipients.add(issue.getAssignedTo());
        }
        Stream.of(
                userRepository.findByRoleAndIsActive(User.UserRole.MANAGER, true).stream(),
                userRepository.findByRoleAndIsActive(User.UserRole.ADMIN, true).stream(),
                userRepository.findByRoleAndIsActive(User.UserRole.SUPER_ADMIN, true).stream()
        ).flatMap(s -> s).map(User::getId).forEach(recipients::add);

        recipients.forEach(userId -> notificationService.createNotification(userId, issue.getId(), title, message, type));
    }
}
