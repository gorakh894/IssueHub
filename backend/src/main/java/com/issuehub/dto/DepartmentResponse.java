package com.issuehub.dto;

import com.issuehub.model.Department;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DepartmentResponse {

    private String id;
    private String name;
    private String code;
    private String description;
    private String headUserId;
    private String headName;
    private Boolean isActive;
    private LocalDateTime createdAt;

    public static DepartmentResponse fromDepartment(Department department) {
        return DepartmentResponse.builder()
                .id(department.getId())
                .name(department.getName())
                .code(department.getCode())
                .description(department.getDescription())
                .headUserId(department.getHeadUserId())
                .headName(department.getHeadName())
                .isActive(department.getIsActive())
                .createdAt(department.getCreatedAt())
                .build();
    }
}
