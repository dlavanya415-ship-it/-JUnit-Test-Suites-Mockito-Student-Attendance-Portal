package com.portal.attendance.dto;

import com.portal.attendance.model.AttendanceRecord;
import com.portal.attendance.model.AttendanceStatus;

import java.time.Instant;
import java.time.LocalDate;

public record AttendanceResponse(
        Long id,
        String studentId,
        String courseCode,
        LocalDate sessionDate,
        AttendanceStatus status,
        String notes,
        Instant recordedAt
) {
    public static AttendanceResponse from(AttendanceRecord record) {
        return new AttendanceResponse(
                record.getId(),
                record.getStudentId(),
                record.getCourseCode(),
                record.getSessionDate(),
                record.getStatus(),
                record.getNotes(),
                record.getRecordedAt()
        );
    }
}
