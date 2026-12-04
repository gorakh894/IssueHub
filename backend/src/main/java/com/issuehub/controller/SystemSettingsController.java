package com.issuehub.controller;

import com.issuehub.model.SystemSetting;
import com.issuehub.service.SystemSettingsService;
import com.issuehub.util.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
public class SystemSettingsController {

    private final SystemSettingsService systemSettingsService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<SystemSetting>> getSettings() {
        return ResponseEntity.ok(ApiResponse.success("System settings retrieved", systemSettingsService.getSettings()));
    }

    @PutMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<SystemSetting>> updateSettings(
            @RequestBody SystemSetting request,
            Authentication authentication) {
        SystemSetting updated = systemSettingsService.updateSettings(request, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("System settings updated", updated));
    }
}
