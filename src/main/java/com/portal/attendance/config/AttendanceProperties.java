package com.portal.attendance.config;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Strongly-typed, validated externalized configuration for the Student Attendance Portal.
 * Bound from the {@code attendance.*} prefix in {@code src/main/resources/application.yml}.
 */
@Validated
@ConfigurationProperties(prefix = "attendance")
public record AttendanceProperties(
        @Min(1) @Max(500_000) int datasetSize,
        @Min(1) @Max(10_000) int batchSize,
        @Min(1) @Max(512) int maxQueryLength,
        @Min(1) @Max(2_048) int maxNotesLength,
        @Min(1) @Max(120_000) long seedBudgetMs,
        @Min(1) @Max(30_000) long queryBudgetMs,
        @Min(1) @Max(30_000) long batchFlushBudgetMs
) {
    public AttendanceProperties {
        if (batchSize > datasetSize) {
            throw new IllegalArgumentException("attendance.batch-size must not exceed attendance.dataset-size");
        }
    }
}
