package com.portal.attendance.dto;

import com.portal.attendance.model.AttendanceStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record AttendanceRequest(
        @NotBlank(message = "studentId is required")
        @Size(max = 512, message = "studentId exceeds maximum accepted payload length")
        String studentId,

        @NotBlank(message = "courseCode is required")
        @Size(max = 512, message = "courseCode exceeds maximum accepted payload length")
        String courseCode,

        @NotNull(message = "sessionDate is required")
        LocalDate sessionDate,

        @NotNull(message = "status is required")
        AttendanceStatus status,

        @Size(max = 2048, message = "notes exceeds maximum accepted payload length")
        String notes
) {
}
