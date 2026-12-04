package com.issuehub.controller;

import com.issuehub.dto.DashboardStatsResponse;
import com.issuehub.service.DashboardService;
import com.issuehub.util.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Dashboard Controller
 * REST API for dashboard statistics and analytics
 */
@RestController
@RequestMapping("/api/dashboard")
@RequiredArgsConstructor
public class DashboardController {

    private final DashboardService dashboardService;

    /**
     * Get reporter dashboard statistics (Student / Faculty / Employee)
     * GET /api/dashboard/employee
     */
    @GetMapping({"/employee", "/reporter"})
    @PreAuthorize("hasAnyRole('STUDENT', 'FACULTY', 'EMPLOYEE')")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getEmployeeDashboard(
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        DashboardStatsResponse stats = dashboardService.getEmployeeDashboard(userEmail);
        
        return ResponseEntity.ok(
                ApiResponse.success("Dashboard retrieved successfully", stats)
        );
    }

    /**
     * Get manager/admin dashboard statistics
     * GET /api/dashboard/manager
     */
    @GetMapping("/manager")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getManagerDashboard(
            @RequestParam(defaultValue = "7") int days) {
        DashboardStatsResponse stats = dashboardService.getManagerDashboard(days);
        
        return ResponseEntity.ok(
                ApiResponse.success("Manager dashboard retrieved successfully", stats)
        );
    }

    /**
     * Get department head dashboard statistics
     * GET /api/dashboard/department
     */
    @GetMapping("/department")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getDepartmentDashboard(
            Authentication authentication) {
        DashboardStatsResponse stats = dashboardService.getDepartmentDashboard(authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Department dashboard retrieved successfully", stats)
        );
    }

    /**
     * Get super admin system-wide dashboard statistics
     * GET /api/dashboard/super-admin
     */
    @GetMapping("/super-admin")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getSuperAdminDashboard(
            @RequestParam(defaultValue = "7") int days) {
        DashboardStatsResponse stats = dashboardService.getSuperAdminDashboard(days);
        return ResponseEntity.ok(
                ApiResponse.success("Super Admin dashboard retrieved successfully", stats)
        );
    }

    /**
     * Get technician dashboard statistics
     * GET /api/dashboard/technician
     */
    @GetMapping("/technician")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public ResponseEntity<ApiResponse<DashboardStatsResponse>> getTechnicianDashboard(
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        DashboardStatsResponse stats = dashboardService.getTechnicianDashboard(userEmail);
        
        return ResponseEntity.ok(
                ApiResponse.success("Technician dashboard retrieved successfully", stats)
        );
    }
}
