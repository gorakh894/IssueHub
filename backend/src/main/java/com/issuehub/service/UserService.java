package com.issuehub.service;

import com.issuehub.dto.CreateUserRequest;
import com.issuehub.dto.UpdateProfileRequest;
import com.issuehub.dto.UpdateRoleRequest;
import com.issuehub.dto.UserResponse;
import com.issuehub.exception.DuplicateResourceException;
import com.issuehub.exception.ResourceNotFoundException;
import com.issuehub.exception.UnauthorizedException;
import com.issuehub.model.Department;
import com.issuehub.model.Issue;
import com.issuehub.model.User;
import com.issuehub.repository.DepartmentRepository;
import com.issuehub.repository.IssueRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.stream.Collectors;

/**
 * User Service
 * Business logic for user operations
 */
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final IssueRepository issueRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final FileUploadService fileUploadService;
    private final AuditLogService auditLogService;

    /**
     * Get all users
     */
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll()
                .stream()
                .map(UserResponse::fromUser)
                .collect(Collectors.toList());
    }

    /**
     * Get users by role
     */
    public List<UserResponse> getUsersByRole(User.UserRole role) {
        return userRepository.findByRole(role)
                .stream()
                .map(UserResponse::fromUser)
                .collect(Collectors.toList());
    }

    /**
     * Get all technicians with workload counts
     */
    public List<UserResponse> getAllTechnicians() {
        return userRepository.findByRole(User.UserRole.TECHNICIAN)
                .stream()
                .map(this::toTechnicianResponseWithWorkload)
                .collect(Collectors.toList());
    }

    /**
     * Get active technicians with workload counts
     */
    public List<UserResponse> getActiveTechnicians() {
        return userRepository.findByRoleAndIsActive(User.UserRole.TECHNICIAN, true)
                .stream()
                .map(this::toTechnicianResponseWithWorkload)
                .collect(Collectors.toList());
    }

    private UserResponse toTechnicianResponseWithWorkload(User technician) {
        UserResponse response = UserResponse.fromUser(technician);
        List<Issue> assignedIssues = issueRepository.findByAssignedTo(technician.getId());
        long total = assignedIssues.size();
        long inProgress = assignedIssues.stream()
                .filter(i -> i.getStatus() == Issue.Status.IN_PROGRESS)
                .count();
        long resolved = assignedIssues.stream()
                .filter(i -> i.getStatus() == Issue.Status.RESOLVED || i.getStatus() == Issue.Status.CLOSED)
                .count();
        long compliant = assignedIssues.stream()
                .filter(i -> !Boolean.TRUE.equals(i.getSlaBreached()))
                .count();

        response.setAssignedIssuesCount(total);
        response.setInProgressIssuesCount(inProgress);
        response.setResolvedIssuesCount(resolved);
        response.setSlaCompliance(total > 0 ? Math.round(((double) compliant / total) * 10000.0) / 100.0 : 100.0);
        return response;
    }

    /**
     * Get user by ID (self or Manager/Admin)
     */
    public UserResponse getUserById(String id, String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        boolean isPrivileged = caller.getRole() == User.UserRole.ADMIN
                || caller.getRole() == User.UserRole.SUPER_ADMIN
                || caller.getRole() == User.UserRole.MANAGER
                || caller.getRole() == User.UserRole.DEPARTMENT_HEAD;
        if (!isPrivileged && !caller.getId().equals(user.getId())) {
            throw new UnauthorizedException("You can only view your own profile");
        }
        return UserResponse.fromUser(user);
    }

    /**
     * Create user by Admin / Super Admin
     */
    @Transactional
    public UserResponse createUser(CreateUserRequest request, String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if ((request.getRole() == User.UserRole.ADMIN || request.getRole() == User.UserRole.SUPER_ADMIN)
                && caller.getRole() != User.UserRole.SUPER_ADMIN) {
            throw new UnauthorizedException("Only Super Admin can create Admin or Super Admin accounts");
        }

        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("User", "email", email);
        }

        String employeeId = request.getEmployeeId() != null && !request.getEmployeeId().trim().isEmpty()
                ? request.getEmployeeId().trim()
                : null;
        if (employeeId != null && userRepository.existsByEmployeeId(employeeId)) {
            throw new DuplicateResourceException("User", "employeeId", employeeId);
        }

        String deptName = request.getDepartment();
        String deptId = request.getDepartmentId();
        if (deptId != null && !deptId.isBlank()) {
            Department dept = departmentRepository.findById(deptId.trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Department", "id", request.getDepartmentId()));
            deptId = dept.getId();
            if (deptName == null || deptName.isBlank()) {
                deptName = dept.getName();
            }
        }

        User newUser = User.builder()
                .name(request.getName().trim())
                .email(email)
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone() != null ? request.getPhone().trim() : null)
                .role(request.getRole())
                .department(deptName != null ? deptName.trim() : null)
                .departmentId(deptId)
                .employeeId(employeeId)
                .isActive(true)
                .build();

        User savedUser = userRepository.save(newUser);
        auditLogService.logCurrentActor("USER_CREATED", "USER", savedUser.getId(),
                "Created user " + savedUser.getEmail() + " with role " + savedUser.getRole());
        return UserResponse.fromUser(savedUser);
    }

    /**
     * Update user role (Admin / Super Admin)
     */
    @Transactional
    public UserResponse updateUserRole(String userId, UpdateRoleRequest request, String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        User target = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        boolean involvesAdmin = request.getRole() == User.UserRole.ADMIN
                || request.getRole() == User.UserRole.SUPER_ADMIN
                || target.getRole() == User.UserRole.ADMIN
                || target.getRole() == User.UserRole.SUPER_ADMIN;
        if (involvesAdmin && caller.getRole() != User.UserRole.SUPER_ADMIN) {
            throw new UnauthorizedException("Only Super Admin can assign or modify Admin / Super Admin roles");
        }

        User.UserRole oldRole = target.getRole();
        target.setRole(request.getRole());
        User savedTarget = userRepository.save(target);
        auditLogService.log(caller, "USER_ROLE_UPDATED", "USER", savedTarget.getId(),
                "Changed role for " + savedTarget.getEmail() + " from " + oldRole + " to " + savedTarget.getRole());
        return UserResponse.fromUser(savedTarget);
    }

    /**
     * Update user profile (self or Manager/Admin)
     */
    @Transactional
    public UserResponse updateUser(String id, UpdateProfileRequest request, String callerEmail) {
        User caller = userRepository.findByEmail(callerEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        boolean isPrivileged = caller.getRole() == User.UserRole.ADMIN
                || caller.getRole() == User.UserRole.SUPER_ADMIN
                || caller.getRole() == User.UserRole.MANAGER;
        if (!isPrivileged && !caller.getId().equals(user.getId())) {
            throw new UnauthorizedException("You can only update your own profile");
        }

        String trimmedEmployeeId = request.getEmployeeId() != null && !request.getEmployeeId().trim().isEmpty()
                ? request.getEmployeeId().trim()
                : null;
        if (trimmedEmployeeId != null && !trimmedEmployeeId.equals(user.getEmployeeId())
                && userRepository.existsByEmployeeId(trimmedEmployeeId)) {
            throw new DuplicateResourceException("User", "employeeId", trimmedEmployeeId);
        }

        user.setName(request.getName().trim());
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : user.getPhone());
        user.setDepartment(request.getDepartment() != null ? request.getDepartment().trim() : user.getDepartment());
        user.setEmployeeId(trimmedEmployeeId);

        User updatedUser = userRepository.save(user);
        return UserResponse.fromUser(updatedUser);
    }

    /**
     * Update user profile image
     */
    @Transactional
    public UserResponse updateProfileImage(String userEmail, MultipartFile file) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Delete old profile image if exists
        if (user.getProfileImage() != null && !user.getProfileImage().isEmpty()) {
            String oldPublicId = fileUploadService.extractPublicId(user.getProfileImage());
            if (oldPublicId != null) {
                try {
                    fileUploadService.deleteFile(oldPublicId);
                } catch (Exception e) {
                    // Log but don't fail the update
                }
            }
        }

        // Upload new profile image
        var uploadResponse = fileUploadService.uploadFile(file, "profiles");
        user.setProfileImage(uploadResponse.getUrl());

        User updatedUser = userRepository.save(user);
        return UserResponse.fromUser(updatedUser);
    }

    /**
     * Delete profile image
     */
    @Transactional
    public UserResponse deleteProfileImage(String userEmail) {
        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        if (user.getProfileImage() != null && !user.getProfileImage().isEmpty()) {
            String publicId = fileUploadService.extractPublicId(user.getProfileImage());
            if (publicId != null) {
                fileUploadService.deleteFile(publicId);
            }
            user.setProfileImage(null);
            User updatedUser = userRepository.save(user);
            return UserResponse.fromUser(updatedUser);
        }

        return UserResponse.fromUser(user);
    }

    /**
     * Toggle user active status
     */
    @Transactional
    public UserResponse toggleUserStatus(String userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        user.setIsActive(!user.getIsActive());
        User updatedUser = userRepository.save(user);
        auditLogService.logCurrentActor("USER_STATUS_TOGGLED", "USER", updatedUser.getId(),
                "Set active=" + updatedUser.getIsActive() + " for " + updatedUser.getEmail());

        return UserResponse.fromUser(updatedUser);
    }

    /**
     * Get total count of all users
     * @return total number of users
     */
    public long getTotalUsersCount() {
        return userRepository.count();
    }
}
