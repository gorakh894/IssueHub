package com.issuehub.service;

import com.issuehub.dto.SlaPolicyRequest;
import com.issuehub.model.Issue.Priority;
import com.issuehub.model.SlaPolicy;
import com.issuehub.model.User;
import com.issuehub.repository.SlaPolicyRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SlaPolicyService {

    private final SlaPolicyRepository slaPolicyRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public List<SlaPolicy> getAllPolicies() {
        return slaPolicyRepository.findAll().stream()
                .sorted(Comparator.comparing(p -> p.getPriority().ordinal()))
                .collect(Collectors.toList());
    }

    public int getResolutionHours(Priority priority) {
        return slaPolicyRepository.findByPriority(priority)
                .filter(p -> Boolean.TRUE.equals(p.getIsActive()) && p.getResolutionHours() != null)
                .map(SlaPolicy::getResolutionHours)
                .orElseGet(() -> defaultHours(priority));
    }

    @Transactional
    public SlaPolicy updatePolicy(Priority priority, SlaPolicyRequest request, String actorEmail) {
        SlaPolicy policy = slaPolicyRepository.findByPriority(priority)
                .orElseGet(() -> SlaPolicy.builder().priority(priority).build());

        policy.setResponseHours(request.getResponseHours());
        policy.setResolutionHours(request.getResolutionHours());
        if (request.getWarningThresholdPercent() != null) {
            policy.setWarningThresholdPercent(request.getWarningThresholdPercent());
        }
        if (request.getAutoEscalateOnBreach() != null) {
            policy.setAutoEscalateOnBreach(request.getAutoEscalateOnBreach());
        }
        if (request.getIsActive() != null) {
            policy.setIsActive(request.getIsActive());
        }

        SlaPolicy saved = slaPolicyRepository.save(policy);
        User actor = userRepository.findByEmail(actorEmail).orElse(null);
        auditLogService.log(
                actor,
                "SLA_POLICY_UPDATED",
                "SLA_POLICY",
                priority.name(),
                String.format("Updated %s SLA: response=%dh, resolution=%dh, warning=%d%%, autoEscalate=%s",
                        priority.name(), saved.getResponseHours(), saved.getResolutionHours(),
                        saved.getWarningThresholdPercent(), saved.getAutoEscalateOnBreach())
        );
        return saved;
    }

    private int defaultHours(Priority priority) {
        return switch (priority) {
            case LOW -> 72;
            case MEDIUM -> 48;
            case HIGH -> 24;
            case CRITICAL -> 4;
        };
    }
}
