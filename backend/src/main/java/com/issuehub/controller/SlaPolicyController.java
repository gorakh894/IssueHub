package com.issuehub.controller;

import com.issuehub.dto.SlaPolicyRequest;
import com.issuehub.model.Issue.Priority;
import com.issuehub.model.SlaPolicy;
import com.issuehub.service.SlaMonitorService;
import com.issuehub.service.SlaPolicyService;
import com.issuehub.util.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sla-policies")
@RequiredArgsConstructor
public class SlaPolicyController {

    private final SlaPolicyService slaPolicyService;
    private final SlaMonitorService slaMonitorService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<List<SlaPolicy>>> getAllPolicies() {
        return ResponseEntity.ok(ApiResponse.success("SLA policies retrieved successfully",
                slaPolicyService.getAllPolicies()));
    }

    @PutMapping("/{priority}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<SlaPolicy>> updatePolicy(
            @PathVariable Priority priority,
            @Valid @RequestBody SlaPolicyRequest request,
            Authentication authentication) {
        SlaPolicy updated = slaPolicyService.updatePolicy(priority, request, authentication.getName());
        return ResponseEntity.ok(ApiResponse.success("SLA policy updated successfully", updated));
    }

    @PostMapping("/check-now")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> runSlaCheckNow() {
        return ResponseEntity.ok(ApiResponse.success("SLA check completed", slaMonitorService.runSlaCheck()));
    }
}
