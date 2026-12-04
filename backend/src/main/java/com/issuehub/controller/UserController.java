package com.issuehub.controller;

import com.issuehub.dto.CreateUserRequest;
import com.issuehub.dto.UpdateProfileRequest;
import com.issuehub.dto.UpdateRoleRequest;
import com.issuehub.dto.UserResponse;
import com.issuehub.model.User;
import com.issuehub.service.UserService;
import com.issuehub.util.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * User Controller
 * REST API for user management
 */
@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    /**
     * Get all users
     * GET /api/users
     */
    @GetMapping
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        List<UserResponse> users = userService.getAllUsers();
        return ResponseEntity.ok(
                ApiResponse.success("Users retrieved successfully", users)
        );
    }

    /**
     * Create user (Admin / Super Admin)
     * POST /api/users
     */
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> createUser(
            @Valid @RequestBody CreateUserRequest request,
            Authentication authentication) {
        UserResponse created = userService.createUser(request, authentication.getName());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("User created successfully", created));
    }

    /**
     * Get users by role
     * GET /api/users/role/{role}
     */
    @GetMapping("/role/{role}")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getUsersByRole(
            @PathVariable User.UserRole role) {
        List<UserResponse> users = userService.getUsersByRole(role);
        return ResponseEntity.ok(
                ApiResponse.success("Users retrieved successfully", users)
        );
    }

    /**
     * Get all technicians
     * GET /api/users/technicians
     */
    @GetMapping("/technicians")
    @PreAuthorize("hasAnyRole('DEPARTMENT_HEAD', 'MANAGER', 'ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllTechnicians(
            @RequestParam(defaultValue = "false") boolean activeOnly) {
        
        List<UserResponse> technicians = activeOnly 
                ? userService.getActiveTechnicians() 
                : userService.getAllTechnicians();
        
        return ResponseEntity.ok(
                ApiResponse.success("Technicians retrieved successfully", technicians)
        );
    }

    /**
     * Update profile image
     * POST /api/users/profile-image
     */
    @PostMapping("/profile-image")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<UserResponse>> updateProfileImage(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        UserResponse user = userService.updateProfileImage(userEmail, file);
        
        return ResponseEntity.ok(
                ApiResponse.success("Profile image updated successfully", user)
        );
    }

    /**
     * Delete profile image
     * DELETE /api/users/profile-image
     */
    @DeleteMapping("/profile-image")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<UserResponse>> deleteProfileImage(
            Authentication authentication) {
        
        String userEmail = authentication.getName();
        UserResponse user = userService.deleteProfileImage(userEmail);
        
        return ResponseEntity.ok(
                ApiResponse.success("Profile image deleted successfully", user)
        );
    }

    /**
     * Get user by ID
     * GET /api/users/{id}
     */
    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(
            @PathVariable String id,
            Authentication authentication) {
        UserResponse user = userService.getUserById(id, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("User retrieved successfully", user)
        );
    }

    /**
     * Update user profile
     * PUT /api/users/{id}
     */
    @PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<UserResponse>> updateUser(
            @PathVariable String id,
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication) {
        UserResponse user = userService.updateUser(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("Profile updated successfully", user)
        );
    }

    /**
     * Update user role (Admin / Super Admin)
     * PATCH /api/users/{id}/role
     */
    @PatchMapping("/{id}/role")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserRole(
            @PathVariable String id,
            @Valid @RequestBody UpdateRoleRequest request,
            Authentication authentication) {
        UserResponse user = userService.updateUserRole(id, request, authentication.getName());
        return ResponseEntity.ok(
                ApiResponse.success("User role updated successfully", user)
        );
    }

    /**
     * Toggle user active status
     * PATCH /api/users/{id}/toggle-status
     */
    @PatchMapping("/{id}/toggle-status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<UserResponse>> toggleUserStatus(@PathVariable String id) {
        UserResponse user = userService.toggleUserStatus(id);
        
        String statusMessage = user.getIsActive() ? "activated" : "deactivated";
        return ResponseEntity.ok(
                ApiResponse.success("User " + statusMessage + " successfully", user)
        );
    }
}
