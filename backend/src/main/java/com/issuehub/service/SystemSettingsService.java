package com.issuehub.service;

import com.issuehub.model.SystemSetting;
import com.issuehub.model.User;
import com.issuehub.repository.SystemSettingRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SystemSettingsService {

    private final SystemSettingRepository systemSettingRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public SystemSetting getSettings() {
        return systemSettingRepository.findById("default")
                .orElseGet(() -> systemSettingRepository.save(SystemSetting.builder().id("default").build()));
    }

    @Transactional
    public SystemSetting updateSettings(SystemSetting incoming, String actorEmail) {
        SystemSetting current = getSettings();
        if (incoming.getInstitutionName() != null && !incoming.getInstitutionName().isBlank()) {
            current.setInstitutionName(incoming.getInstitutionName().trim());
        }
        if (incoming.getSupportEmail() != null && !incoming.getSupportEmail().isBlank()) {
            current.setSupportEmail(incoming.getSupportEmail().trim());
        }
        if (incoming.getAllowPublicRegistration() != null) {
            current.setAllowPublicRegistration(incoming.getAllowPublicRegistration());
        }
        if (incoming.getMaxAttachmentsPerIssue() != null && incoming.getMaxAttachmentsPerIssue() >= 1) {
            current.setMaxAttachmentsPerIssue(Math.min(incoming.getMaxAttachmentsPerIssue(), 10));
        }
        if (incoming.getSlaMonitoringEnabled() != null) {
            current.setSlaMonitoringEnabled(incoming.getSlaMonitoringEnabled());
        }
        current.setUpdatedBy(actorEmail);

        SystemSetting saved = systemSettingRepository.save(current);
        User actor = userRepository.findByEmail(actorEmail).orElse(null);
        auditLogService.log(
                actor,
                "SYSTEM_SETTINGS_UPDATED",
                "SYSTEM_SETTING",
                "default",
                String.format("Updated settings: institution=%s, allowPublicReg=%s, slaMonitoring=%s",
                        saved.getInstitutionName(), saved.getAllowPublicRegistration(), saved.getSlaMonitoringEnabled())
        );
        return saved;
    }
}
