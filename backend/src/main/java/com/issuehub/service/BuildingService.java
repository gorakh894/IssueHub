package com.issuehub.service;

import com.issuehub.dto.BuildingRequest;
import com.issuehub.dto.BuildingResponse;
import com.issuehub.exception.DuplicateResourceException;
import com.issuehub.exception.ResourceNotFoundException;
import com.issuehub.model.Building;
import com.issuehub.model.Department;
import com.issuehub.repository.BuildingRepository;
import com.issuehub.repository.DepartmentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BuildingService {

    private final BuildingRepository buildingRepository;
    private final DepartmentRepository departmentRepository;
    private final AuditLogService auditLogService;

    @Transactional
    public BuildingResponse createBuilding(BuildingRequest request) {
        String name = request.getName().trim();
        if (buildingRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Building", "name", name);
        }

        String code = normalizeCode(request.getCode());
        if (code != null && buildingRepository.existsByCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Building", "code", code);
        }

        Department department = resolveDepartment(request.getDepartmentId());

        Building building = Building.builder()
                .name(name)
                .code(code)
                .floors(request.getFloors() != null ? request.getFloors() : 1)
                .departmentId(department != null ? department.getId() : null)
                .departmentName(department != null ? department.getName() : null)
                .description(request.getDescription())
                .isActive(true)
                .build();

        Building saved = buildingRepository.save(building);
        auditLogService.logCurrentActor("BUILDING_CREATED", "BUILDING", saved.getId(),
                "Created building: " + saved.getName());
        return BuildingResponse.fromBuilding(saved);
    }

    public List<BuildingResponse> getAllBuildings() {
        return buildingRepository.findAll().stream()
                .map(BuildingResponse::fromBuilding)
                .collect(Collectors.toList());
    }

    public List<BuildingResponse> getActiveBuildings() {
        return buildingRepository.findByIsActive(true).stream()
                .map(BuildingResponse::fromBuilding)
                .collect(Collectors.toList());
    }

    @Transactional
    public BuildingResponse updateBuilding(String id, BuildingRequest request) {
        Building building = buildingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Building", "id", id));

        String name = request.getName().trim();
        buildingRepository.findByNameIgnoreCase(name).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new DuplicateResourceException("Building", "name", name);
            }
        });

        String code = normalizeCode(request.getCode());
        if (code != null && !code.equalsIgnoreCase(building.getCode())
                && buildingRepository.existsByCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Building", "code", code);
        }

        Department department = resolveDepartment(request.getDepartmentId());

        building.setName(name);
        building.setCode(code);
        building.setFloors(request.getFloors() != null ? request.getFloors() : building.getFloors());
        building.setDepartmentId(department != null ? department.getId() : null);
        building.setDepartmentName(department != null ? department.getName() : null);
        building.setDescription(request.getDescription());

        Building saved = buildingRepository.save(building);
        auditLogService.logCurrentActor("BUILDING_UPDATED", "BUILDING", saved.getId(),
                "Updated building: " + saved.getName());
        return BuildingResponse.fromBuilding(saved);
    }

    @Transactional
    public BuildingResponse toggleStatus(String id) {
        Building building = buildingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Building", "id", id));
        building.setIsActive(!Boolean.TRUE.equals(building.getIsActive()));
        Building saved = buildingRepository.save(building);
        auditLogService.logCurrentActor("BUILDING_STATUS_TOGGLED", "BUILDING", saved.getId(),
                "Set active=" + saved.getIsActive() + " for " + saved.getName());
        return BuildingResponse.fromBuilding(saved);
    }

    @Transactional
    public void deleteBuilding(String id) {
        Building building = buildingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Building", "id", id));
        buildingRepository.delete(building);
        auditLogService.logCurrentActor("BUILDING_DELETED", "BUILDING", id,
                "Deleted building: " + building.getName());
    }

    private Department resolveDepartment(String departmentId) {
        if (departmentId == null || departmentId.trim().isEmpty()) {
            return null;
        }
        return departmentRepository.findById(departmentId.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", departmentId));
    }

    private String normalizeCode(String code) {
        return code != null && !code.trim().isEmpty() ? code.trim().toUpperCase() : null;
    }
}
