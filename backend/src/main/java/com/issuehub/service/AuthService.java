package com.issuehub.service;

import com.issuehub.dto.AuthResponse;
import com.issuehub.dto.ChangePasswordRequest;
import com.issuehub.dto.LoginRequest;
import com.issuehub.dto.RegisterRequest;
import com.issuehub.dto.UserResponse;
import com.issuehub.exception.BadRequestException;
import com.issuehub.exception.DuplicateResourceException;
import com.issuehub.model.User;
import com.issuehub.repository.UserRepository;
import com.issuehub.security.CustomUserDetailsService;
import com.issuehub.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Authentication Service
 * Handles user registration and login
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final CustomUserDetailsService userDetailsService;
    private final SystemSettingsService systemSettingsService;
    private final AuditLogService auditLogService;

    /**
     * Register new user (public signup restricted to reporter roles)
     */
    public AuthResponse register(RegisterRequest request) {
        if (!Boolean.TRUE.equals(systemSettingsService.getSettings().getAllowPublicRegistration())) {
            throw new BadRequestException("Public registration is currently disabled by administrator");
        }

        if (request.getRole() != User.UserRole.STUDENT
                && request.getRole() != User.UserRole.FACULTY
                && request.getRole() != User.UserRole.EMPLOYEE) {
            throw new BadRequestException(
                    "Public registration is only available for Student, Faculty, or Staff accounts");
        }

        // Check if email already exists
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new DuplicateResourceException("User", "email", request.getEmail());
        }

        // Check if employee ID already exists (if provided and not empty)
        if (request.getEmployeeId() != null && !request.getEmployeeId().trim().isEmpty()) {
            if (userRepository.existsByEmployeeId(request.getEmployeeId().trim())) {
                throw new DuplicateResourceException("User", "employeeId", request.getEmployeeId());
            }
        }

        // Create new user
        User user = User.builder()
                .name(request.getName())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .role(request.getRole())
                .department(request.getDepartment())
                .employeeId(request.getEmployeeId() != null && !request.getEmployeeId().trim().isEmpty() 
                    ? request.getEmployeeId().trim() 
                    : null)
                .isActive(true)
                .build();

        // Save user
        User savedUser = userRepository.save(user);
        auditLogService.log(savedUser, "USER_REGISTERED", "USER", savedUser.getId(),
                "Registered user " + savedUser.getEmail() + " (" + savedUser.getRole() + ")");

        // Generate JWT token
        UserDetails userDetails = userDetailsService.loadUserByUsername(savedUser.getEmail());
        String jwtToken = jwtService.generateToken(userDetails);

        // Return response
        return new AuthResponse(jwtToken, UserResponse.fromUser(savedUser));
    }

    /**
     * Authenticate user login
     */
    public AuthResponse login(LoginRequest request) {
        // Authenticate user
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail(),
                        request.getPassword()
                )
        );

        // Load user details
        User user = userDetailsService.loadUserEntityByEmail(request.getEmail());
        auditLogService.log(user, "USER_LOGIN", "USER", user.getId(), "User logged in: " + user.getEmail());

        // Generate JWT token
        UserDetails userDetails = userDetailsService.loadUserByUsername(request.getEmail());
        String jwtToken = jwtService.generateToken(userDetails);

        // Return response
        return new AuthResponse(jwtToken, UserResponse.fromUser(user));
    }

    /**
     * Get current authenticated user
     */
    public UserResponse getCurrentUser(String email) {
        User user = userDetailsService.loadUserEntityByEmail(email);
        return UserResponse.fromUser(user);
    }

    /**
     * Change password for current authenticated user
     */
    public void changePassword(String email, ChangePasswordRequest request) {
        User user = userDetailsService.loadUserEntityByEmail(email);

        if (!passwordEncoder.matches(request.getCurrentPassword(), user.getPassword())) {
            throw new BadRequestException("Current password is incorrect");
        }

        if (passwordEncoder.matches(request.getNewPassword(), user.getPassword())) {
            throw new BadRequestException("New password must be different from current password");
        }

        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        auditLogService.log(user, "PASSWORD_CHANGED", "USER", user.getId(), "Password updated for " + user.getEmail());
    }
}
