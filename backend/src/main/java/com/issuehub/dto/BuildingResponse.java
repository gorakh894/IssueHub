package com.issuehub.dto;

import com.issuehub.model.Building;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BuildingResponse {

    private String id;
    private String name;
    private String code;
    private Integer floors;
    private String departmentId;
    private String departmentName;
    private String description;
    private Boolean isActive;
    private LocalDateTime createdAt;

    public static BuildingResponse fromBuilding(Building building) {
        return BuildingResponse.builder()
                .id(building.getId())
                .name(building.getName())
                .code(building.getCode())
                .floors(building.getFloors())
                .departmentId(building.getDepartmentId())
                .departmentName(building.getDepartmentName())
                .description(building.getDescription())
                .isActive(building.getIsActive())
                .createdAt(building.getCreatedAt())
                .build();
    }
}
