package com.issuehub.controller;

import com.issuehub.dto.BuildingRequest;
import com.issuehub.dto.BuildingResponse;
import com.issuehub.service.BuildingService;
import com.issuehub.util.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/buildings")
@RequiredArgsConstructor
public class BuildingController {

    private final BuildingService buildingService;

    @GetMapping
    @PreAuthorize("hasAnyRole('STUDENT', 'FACULTY', 'EMPLOYEE', 'DEPARTMENT_HEAD', 'MANAGER', 'TECHNICIAN', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<BuildingResponse>>> getAllBuildings(
            @RequestParam(required = false, defaultValue = "false") boolean activeOnly) {
        List<BuildingResponse> buildings = activeOnly
                ? buildingService.getActiveBuildings()
                : buildingService.getAllBuildings();
        return ResponseEntity.ok(ApiResponse.success("Buildings retrieved successfully", buildings));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<BuildingResponse>> createBuilding(
            @Valid @RequestBody BuildingRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Building created successfully",
                        buildingService.createBuilding(request)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<BuildingResponse>> updateBuilding(
            @PathVariable String id,
            @Valid @RequestBody BuildingRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Building updated successfully",
                buildingService.updateBuilding(id, request)));
    }

    @PatchMapping("/{id}/toggle-status")
    @PreAuthorize("hasAnyRole('MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<BuildingResponse>> toggleStatus(@PathVariable String id) {
        BuildingResponse updated = buildingService.toggleStatus(id);
        return ResponseEntity.ok(ApiResponse.success(
                Boolean.TRUE.equals(updated.getIsActive()) ? "Building activated" : "Building deactivated",
                updated));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Object>> deleteBuilding(@PathVariable String id) {
        buildingService.deleteBuilding(id);
        return ResponseEntity.ok(ApiResponse.success("Building deleted successfully"));
    }
}
