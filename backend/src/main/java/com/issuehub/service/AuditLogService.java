package com.issuehub.service;

import com.issuehub.model.AuditLog;
import com.issuehub.model.User;
import com.issuehub.repository.AuditLogRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.support.PageableExecutionUtils;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;
    private final MongoTemplate mongoTemplate;

    public void log(User actor, String action, String entityType, String entityId, String details) {
        AuditLog entry = AuditLog.builder()
                .actorId(actor != null ? actor.getId() : "SYSTEM")
                .actorName(actor != null ? actor.getName() : "System")
                .actorEmail(actor != null ? actor.getEmail() : "system@issuehub.local")
                .actorRole(actor != null && actor.getRole() != null ? actor.getRole().name() : "SYSTEM")
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .timestamp(LocalDateTime.now())
                .build();
        auditLogRepository.save(entry);
    }

    public void logSystem(String action, String entityType, String entityId, String details) {
        log(null, action, entityType, entityId, details);
    }

    public void logCurrentActor(String action, String entityType, String entityId, String details) {
        User actor = null;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getName() != null
                && !"anonymousUser".equals(auth.getName())) {
            actor = userRepository.findByEmail(auth.getName()).orElse(null);
        }
        log(actor, action, entityType, entityId, details);
    }

    public Page<AuditLog> getAuditLogs(String action, String entityType, String actorEmail, Pageable pageable) {
        List<Criteria> criteria = new ArrayList<>();
        if (action != null && !action.isBlank()) {
            criteria.add(Criteria.where("action").is(action.trim()));
        }
        if (entityType != null && !entityType.isBlank()) {
            criteria.add(Criteria.where("entityType").is(entityType.trim()));
        }
        if (actorEmail != null && !actorEmail.isBlank()) {
            criteria.add(Criteria.where("actorEmail").regex(Pattern.quote(actorEmail.trim()), "i"));
        }

        Query query = new Query();
        if (!criteria.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteria.toArray(new Criteria[0])));
        }
        long total = mongoTemplate.count(query, AuditLog.class);
        query.with(pageable);
        List<AuditLog> logs = mongoTemplate.find(query, AuditLog.class);
        return PageableExecutionUtils.getPage(logs, pageable, () -> total);
    }
}
