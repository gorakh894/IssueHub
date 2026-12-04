package com.issuehub.service;

import com.issuehub.dto.DepartmentRequest;
import com.issuehub.dto.DepartmentResponse;
import com.issuehub.exception.BadRequestException;
import com.issuehub.exception.DuplicateResourceException;
import com.issuehub.exception.ResourceNotFoundException;
import com.issuehub.model.Department;
import com.issuehub.model.User;
import com.issuehub.repository.DepartmentRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    @Transactional
    public DepartmentResponse createDepartment(DepartmentRequest request) {
        String name = request.getName().trim();
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new DuplicateResourceException("Department", "name", name);
        }

        String code = normalizeCode(request.getCode());
        if (code != null && departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Department", "code", code);
        }

        User head = resolveDepartmentHead(request.getHeadUserId());

        Department department = Department.builder()
                .name(name)
                .code(code)
                .description(request.getDescription())
                .headUserId(head != null ? head.getId() : null)
                .headName(head != null ? head.getName() : null)
                .isActive(true)
                .build();

        Department saved = departmentRepository.save(department);
        syncUserDepartment(head, saved);
        auditLogService.logCurrentActor("DEPARTMENT_CREATED", "DEPARTMENT", saved.getId(),
                "Created department: " + saved.getName());
        return DepartmentResponse.fromDepartment(saved);
    }

    public List<DepartmentResponse> getAllDepartments() {
        return departmentRepository.findAll().stream()
                .map(DepartmentResponse::fromDepartment)
                .collect(Collectors.toList());
    }

    public List<DepartmentResponse> getActiveDepartments() {
        return departmentRepository.findByIsActive(true).stream()
                .map(DepartmentResponse::fromDepartment)
                .collect(Collectors.toList());
    }

    public DepartmentResponse getDepartmentById(String id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", id));
        return DepartmentResponse.fromDepartment(department);
    }

    @Transactional
    public DepartmentResponse updateDepartment(String id, DepartmentRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", id));

        String name = request.getName().trim();
        departmentRepository.findByNameIgnoreCase(name).ifPresent(existing -> {
            if (!existing.getId().equals(id)) {
                throw new DuplicateResourceException("Department", "name", name);
            }
        });

        String code = normalizeCode(request.getCode());
        if (code != null && !code.equalsIgnoreCase(department.getCode())
                && departmentRepository.existsByCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Department", "code", code);
        }

        User head = resolveDepartmentHead(request.getHeadUserId());

        department.setName(name);
        department.setCode(code);
        department.setDescription(request.getDescription());
        department.setHeadUserId(head != null ? head.getId() : null);
        department.setHeadName(head != null ? head.getName() : null);

        Department updated = departmentRepository.save(department);
        syncUserDepartment(head, updated);
        auditLogService.logCurrentActor("DEPARTMENT_UPDATED", "DEPARTMENT", updated.getId(),
                "Updated department: " + updated.getName());
        return DepartmentResponse.fromDepartment(updated);
    }

    @Transactional
    public DepartmentResponse toggleStatus(String id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", id));
        department.setIsActive(!Boolean.TRUE.equals(department.getIsActive()));
        Department saved = departmentRepository.save(department);
        auditLogService.logCurrentActor("DEPARTMENT_STATUS_TOGGLED", "DEPARTMENT", saved.getId(),
                "Set active=" + saved.getIsActive() + " for " + saved.getName());
        return DepartmentResponse.fromDepartment(saved);
    }

    @Transactional
    public void deleteDepartment(String id) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department", "id", id));
        departmentRepository.delete(department);
        auditLogService.logCurrentActor("DEPARTMENT_DELETED", "DEPARTMENT", id,
                "Deleted department: " + department.getName());
    }

    private User resolveDepartmentHead(String headUserId) {
        if (headUserId == null || headUserId.trim().isEmpty()) {
            return null;
        }
        User user = userRepository.findById(headUserId.trim())
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", headUserId));
        if (user.getRole() != User.UserRole.DEPARTMENT_HEAD
                && user.getRole() != User.UserRole.MANAGER
                && user.getRole() != User.UserRole.ADMIN
                && user.getRole() != User.UserRole.SUPER_ADMIN) {
            throw new BadRequestException("Selected user must have DEPARTMENT_HEAD, MANAGER, or ADMIN role");
        }
        return user;
    }

    private void syncUserDepartment(User head, Department department) {
        if (head != null) {
            head.setDepartmentId(department.getId());
            head.setDepartment(department.getName());
            userRepository.save(head);
        }
    }

    private String normalizeCode(String code) {
        return code != null && !code.trim().isEmpty() ? code.trim().toUpperCase() : null;
    }
}
