package com.portal.attendance.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;

/**
 * JPA entity representing a single student attendance record.
 * Uses a pooled sequence generator (allocationSize = 1000) so Hibernate JDBC batching
 * stays active on PostgreSQL and H2 instead of falling back to single-row IDENTITY inserts.
 */
@Entity
@Table(
        name = "attendance_records",
        indexes = {
                @Index(name = "idx_attendance_student_date", columnList = "student_id, session_date"),
                @Index(name = "idx_attendance_course", columnList = "course_code")
        }
)
public class AttendanceRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "attendance_seq")
    @SequenceGenerator(name = "attendance_seq", sequenceName = "attendance_record_seq", allocationSize = 1000)
    private Long id;

    @Column(name = "student_id", nullable = false, length = 64)
    private String studentId;

    @Column(name = "course_code", nullable = false, length = 64)
    private String courseCode;

    @Column(name = "session_date", nullable = false)
    private LocalDate sessionDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 16)
    private AttendanceStatus status;

    @Column(name = "notes", length = 256)
    private String notes;

    @Column(name = "recorded_at", nullable = false, updatable = false)
    private Instant recordedAt;

    protected AttendanceRecord() {
        // Required by JPA
    }

    public AttendanceRecord(
            String studentId,
            String courseCode,
            LocalDate sessionDate,
            AttendanceStatus status,
            String notes,
            Instant recordedAt
    ) {
        this.studentId = studentId;
        this.courseCode = courseCode;
        this.sessionDate = sessionDate;
        this.status = status;
        this.notes = notes;
        this.recordedAt = recordedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getStudentId() {
        return studentId;
    }

    public String getCourseCode() {
        return courseCode;
    }

    public LocalDate getSessionDate() {
        return sessionDate;
    }

    public AttendanceStatus getStatus() {
        return status;
    }

    public String getNotes() {
        return notes;
    }

    public Instant getRecordedAt() {
        return recordedAt;
    }

    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        if (!(other instanceof AttendanceRecord that)) {
            return false;
        }
        return id != null && Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }
}
