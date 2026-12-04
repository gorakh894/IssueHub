package com.issuehub.config;

import com.issuehub.model.Building;
import com.issuehub.model.Category;
import com.issuehub.model.Department;
import com.issuehub.model.Issue;
import com.issuehub.model.SlaPolicy;
import com.issuehub.model.SystemSetting;
import com.issuehub.model.User;
import com.issuehub.repository.BuildingRepository;
import com.issuehub.repository.CategoryRepository;
import com.issuehub.repository.DepartmentRepository;
import com.issuehub.repository.SlaPolicyRepository;
import com.issuehub.repository.SystemSettingRepository;
import com.issuehub.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Arrays;
import java.util.List;

/**
 * Data Seeder Configuration
 * Seeds initial data for development and testing
 */
@Configuration
@RequiredArgsConstructor
@Slf4j
public class DataSeeder {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final BuildingRepository buildingRepository;
    private final SlaPolicyRepository slaPolicyRepository;
    private final SystemSettingRepository systemSettingRepository;
    private final PasswordEncoder passwordEncoder;

    @Bean
    public CommandLineRunner seedData() {
        return args -> {
            seedCategories();
            seedDepartments();
            seedBuildings();
            seedSlaPolicies();
            seedSystemSettings();
            seedUsers();
            seedCampusRoleUsers();
        };
    }

    /**
     * Seed predefined categories
     */
    private void seedCategories() {
        if (categoryRepository.count() > 0) {
            log.info("Categories already exist. Skipping seeding.");
            return;
        }

        List<Category> categories = Arrays.asList(
                Category.builder()
                        .name("Electrical")
                        .description("Electrical-related problems including power outages, wiring issues, and lighting")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("Plumbing")
                        .description("Plumbing issues including leaks, drainage, and water supply problems")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("IT Support")
                        .description("IT-related issues including hardware, software, and network problems")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("Housekeeping")
                        .description("Cleaning and maintenance of facilities")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("Furniture")
                        .description("Furniture-related issues including repairs and replacements")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("Security")
                        .description("Security concerns including access control and surveillance")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("Safety")
                        .description("Safety-related issues including fire hazards and emergency equipment")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("Internet/Network")
                        .description("Internet connectivity and network infrastructure issues")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("HVAC")
                        .description("Heating, Ventilation, and Air Conditioning issues")
                        .isActive(true)
                        .build(),
                
                Category.builder()
                        .name("Other")
                        .description("Other miscellaneous issues")
                        .isActive(true)
                        .build()
        );

        categoryRepository.saveAll(categories);
        log.info("✓ Seeded {} categories", categories.size());
    }

    /**
     * Seed sample users for testing (optional - can be commented out for production)
     */
    private void seedUsers() {
        if (userRepository.count() > 0) {
            log.info("Users already exist. Skipping user seeding.");
            return;
        }

        List<User> users = Arrays.asList(
                // Admin
                User.builder()
                        .name("Admin User")
                        .email("admin@issuehub.com")
                        .password(passwordEncoder.encode("admin123"))
                        .phone("9999999999")
                        .role(User.UserRole.ADMIN)
                        .department("Administration")
                        .employeeId("ADMIN001")
                        .isActive(true)
                        .build(),
                
                // Manager
                User.builder()
                        .name("Manager User")
                        .email("manager@issuehub.com")
                        .password(passwordEncoder.encode("manager123"))
                        .phone("9999999998")
                        .role(User.UserRole.MANAGER)
                        .department("Management")
                        .employeeId("MGR001")
                        .isActive(true)
                        .build(),
                
                // Technicians
                User.builder()
                        .name("John Technician")
                        .email("tech1@issuehub.com")
                        .password(passwordEncoder.encode("tech123"))
                        .phone("9999999997")
                        .role(User.UserRole.TECHNICIAN)
                        .department("Maintenance")
                        .employeeId("TECH001")
                        .isActive(true)
                        .build(),
                
                User.builder()
                        .name("Sarah Technician")
                        .email("tech2@issuehub.com")
                        .password(passwordEncoder.encode("tech123"))
                        .phone("9999999996")
                        .role(User.UserRole.TECHNICIAN)
                        .department("IT Support")
                        .employeeId("TECH002")
                        .isActive(true)
                        .build(),
                
                // Employees
                User.builder()
                        .name("Alice Employee")
                        .email("employee1@issuehub.com")
                        .password(passwordEncoder.encode("emp123"))
                        .phone("9999999995")
                        .role(User.UserRole.EMPLOYEE)
                        .department("Operations")
                        .employeeId("EMP001")
                        .isActive(true)
                        .build(),
                
                User.builder()
                        .name("Bob Employee")
                        .email("employee2@issuehub.com")
                        .password(passwordEncoder.encode("emp123"))
                        .phone("9999999994")
                        .role(User.UserRole.EMPLOYEE)
                        .department("Operations")
                        .employeeId("EMP002")
                        .isActive(true)
                        .build()
        );

        userRepository.saveAll(users);
        log.info("✓ Seeded {} sample users", users.size());
        log.info("===========================================");
        log.info("Sample Login Credentials:");
        log.info("Admin    : admin@issuehub.com / admin123");
        log.info("Manager  : manager@issuehub.com / manager123");
        log.info("Tech 1   : tech1@issuehub.com / tech123");
        log.info("Tech 2   : tech2@issuehub.com / tech123");
        log.info("Employee1: employee1@issuehub.com / emp123");
        log.info("Employee2: employee2@issuehub.com / emp123");
        log.info("===========================================");
    }

    private void seedDepartments() {
        if (departmentRepository.count() > 0) {
            return;
        }
        List<Department> departments = Arrays.asList(
                Department.builder().name("Computer Science & IT").code("CSIT").description("Computing labs, Wi-Fi, projectors, and academic systems").isActive(true).build(),
                Department.builder().name("Electrical & Maintenance").code("ELEC").description("Power supply, HVAC, lighting, and electrical infrastructure").isActive(true).build(),
                Department.builder().name("Hostel & Facilities").code("HOST").description("Student residence rooms, plumbing, and housekeeping").isActive(true).build(),
                Department.builder().name("Campus Administration").code("ADMN").description("Security, furniture, library, and general campus operations").isActive(true).build()
        );
        departmentRepository.saveAll(departments);
        log.info("✓ Seeded {} campus departments", departments.size());
    }

    private void seedBuildings() {
        if (buildingRepository.count() > 0) {
            return;
        }
        List<Building> buildings = Arrays.asList(
                Building.builder().name("Main Academic Block").code("MAB").floors(4).description("Classrooms, lecture halls, and faculty offices").isActive(true).build(),
                Building.builder().name("Science & Engineering Block").code("SEB").floors(5).description("Computer labs, electronics labs, and workshops").isActive(true).build(),
                Building.builder().name("Hostel Block A").code("HBA").floors(4).description("Student residential wing A").isActive(true).build(),
                Building.builder().name("Central Library & Admin").code("CLA").floors(3).description("Library, examination cell, and administration").isActive(true).build()
        );
        buildingRepository.saveAll(buildings);
        log.info("✓ Seeded {} campus buildings", buildings.size());
    }

    private void seedCampusRoleUsers() {
        Department csDept = departmentRepository.findByNameIgnoreCase("Computer Science & IT").orElse(null);
        seedUserIfMissing("Alex Student", "student1@issuehub.com", "student123", "9999999993",
                User.UserRole.STUDENT, csDept != null ? csDept.getName() : "Computer Science & IT",
                csDept != null ? csDept.getId() : null, "STU001");
        seedUserIfMissing("Dr. Maya Faculty", "faculty1@issuehub.com", "faculty123", "9999999992",
                User.UserRole.FACULTY, csDept != null ? csDept.getName() : "Computer Science & IT",
                csDept != null ? csDept.getId() : null, "FAC001");
        User deptHead = seedUserIfMissing("Prof. Raj Head", "depthead@issuehub.com", "head123", "9999999991",
                User.UserRole.DEPARTMENT_HEAD, csDept != null ? csDept.getName() : "Computer Science & IT",
                csDept != null ? csDept.getId() : null, "HOD001");
        if (csDept != null && deptHead != null && csDept.getHeadUserId() == null) {
            csDept.setHeadUserId(deptHead.getId());
            csDept.setHeadName(deptHead.getName());
            departmentRepository.save(csDept);
        }
        seedUserIfMissing("Super Admin", "superadmin@issuehub.com", "super123", "9999999990",
                User.UserRole.SUPER_ADMIN, "Campus Administration", null, "SUPER001");
    }

    private User seedUserIfMissing(String name, String email, String rawPassword, String phone,
                                   User.UserRole role, String deptName, String deptId, String employeeId) {
        return userRepository.findByEmail(email).orElseGet(() -> {
            User created = User.builder()
                    .name(name)
                    .email(email)
                    .password(passwordEncoder.encode(rawPassword))
                    .phone(phone)
                    .role(role)
                    .department(deptName)
                    .departmentId(deptId)
                    .employeeId(employeeId)
                    .isActive(true)
                    .build();
            log.info("✓ Seeded {} user: {}", role, email);
            return userRepository.save(created);
        });
    }

    private void seedSlaPolicies() {
        if (slaPolicyRepository.count() > 0) {
            return;
        }
        List<SlaPolicy> policies = Arrays.asList(
                SlaPolicy.builder().priority(Issue.Priority.CRITICAL).responseHours(1).resolutionHours(4)
                        .warningThresholdPercent(75).autoEscalateOnBreach(true).isActive(true).build(),
                SlaPolicy.builder().priority(Issue.Priority.HIGH).responseHours(4).resolutionHours(24)
                        .warningThresholdPercent(80).autoEscalateOnBreach(true).isActive(true).build(),
                SlaPolicy.builder().priority(Issue.Priority.MEDIUM).responseHours(8).resolutionHours(48)
                        .warningThresholdPercent(80).autoEscalateOnBreach(false).isActive(true).build(),
                SlaPolicy.builder().priority(Issue.Priority.LOW).responseHours(24).resolutionHours(72)
                        .warningThresholdPercent(85).autoEscalateOnBreach(false).isActive(true).build()
        );
        slaPolicyRepository.saveAll(policies);
        log.info("✓ Seeded {} default SLA policies", policies.size());
    }

    private void seedSystemSettings() {
        if (systemSettingRepository.existsById("default")) {
            return;
        }
        SystemSetting settings = SystemSetting.builder()
                .id("default")
                .institutionName("IssueHub Campus")
                .supportEmail("support@issuehub.edu")
                .allowPublicRegistration(true)
                .maxAttachmentsPerIssue(5)
                .slaMonitoringEnabled(true)
                .updatedBy("SYSTEM")
                .build();
        systemSettingRepository.save(settings);
        log.info("✓ Seeded default system settings");
    }
}
