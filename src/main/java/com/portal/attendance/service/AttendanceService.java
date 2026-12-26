package com.portal.attendance.service;

import com.portal.attendance.config.AttendanceProperties;
import com.portal.attendance.dto.AttendanceRequest;
import com.portal.attendance.dto.AttendanceResponse;
import com.portal.attendance.dto.BatchIngestResult;
import com.portal.attendance.exception.AttendanceNotFoundException;
import com.portal.attendance.exception.InvalidAttendanceInputException;
import com.portal.attendance.model.AttendanceRecord;
import com.portal.attendance.model.AttendanceStatus;
import com.portal.attendance.repository.AttendanceRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.regex.Pattern;

/**
 * Core domain service enforcing input hygiene, batched persistence, and monotonic
 * {@link System#nanoTime()} timing logs against externalized {@link AttendanceProperties} budgets.
 */
@Service
public class AttendanceService {

    private static final Logger log = LoggerFactory.getLogger(AttendanceService.class);

    // Strips ASCII control characters (Cc) and Unicode format/BiDi control characters (Cf)
    private static final Pattern CONTROL_AND_FORMAT_CHARS = Pattern.compile("[\\p{Cc}\\p{Cf}]");
    private static final Pattern COLLAPSE_WHITESPACE = Pattern.compile("\\s+");
    private static final double NANOS_PER_MILLISECOND = 1_000_000.0;

    private final AttendanceRepository attendanceRepository;
    private final AttendanceProperties properties;

    public AttendanceService(
            AttendanceRepository attendanceRepository,
            AttendanceProperties properties
    ) {
        this.attendanceRepository = Objects.requireNonNull(attendanceRepository, "attendanceRepository must not be null");
        this.properties = Objects.requireNonNull(properties, "properties must not be null");
    }

    @Transactional
    public AttendanceResponse recordAttendance(AttendanceRequest request) {
        if (request == null) {
            throw new InvalidAttendanceInputException("Attendance request must not be null");
        }
        if (request.sessionDate() == null) {
            throw new InvalidAttendanceInputException("Session date must not be null");
        }
        if (request.status() == null) {
            throw new InvalidAttendanceInputException("Attendance status must not be null");
        }

        long startNanos = System.nanoTime();
        String cleanStudentId = sanitizeRequiredIdentifier(request.studentId(), "studentId");
        String cleanCourseCode = sanitizeRequiredIdentifier(request.courseCode(), "courseCode");
        String cleanNotes = sanitizeOptionalText(request.notes(), properties.maxNotesLength());

        AttendanceRecord entity = new AttendanceRecord(
                cleanStudentId,
                cleanCourseCode,
                request.sessionDate(),
                request.status(),
                cleanNotes,
                Instant.now()
        );

        AttendanceRecord saved = attendanceRepository.save(entity);
        double elapsedMs = toMillis(System.nanoTime() - startNanos);
        log.info("op=recordAttendance status=ok elapsedMs={} id={}",
                formatMs(elapsedMs), saved.getId());

        return AttendanceResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public AttendanceResponse findById(Long id) {
        if (id == null || id <= 0L) {
            throw new InvalidAttendanceInputException("Attendance ID must be a positive number");
        }

        long startNanos = System.nanoTime();
        try {
            AttendanceRecord record = attendanceRepository.findById(id)
                    .orElseThrow(() -> new AttendanceNotFoundException("Attendance record not found"));
            return AttendanceResponse.from(record);
        } finally {
            double elapsedMs = toMillis(System.nanoTime() - startNanos);
            log.info("op=findById elapsedMs={} withinBudget={}",
                    formatMs(elapsedMs), elapsedMs <= properties.queryBudgetMs());
        }
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> findByStudentId(String rawStudentId) {
        long startNanos = System.nanoTime();
        String cleanStudentId = sanitizeRequiredIdentifier(rawStudentId, "studentId");
        try {
            return attendanceRepository.findByStudentIdOrderBySessionDateDesc(cleanStudentId)
                    .stream()
                    .map(AttendanceResponse::from)
                    .toList();
        } finally {
            double elapsedMs = toMillis(System.nanoTime() - startNanos);
            log.info("op=findByStudentId queryLength={} elapsedMs={} withinBudget={}",
                    cleanStudentId.length(), formatMs(elapsedMs), elapsedMs <= properties.queryBudgetMs());
        }
    }

    @Transactional(readOnly = true)
    public List<AttendanceResponse> searchByStudentAndCourse(String rawStudentId, String rawCourseCode) {
        long startNanos = System.nanoTime();
        String cleanStudentId = sanitizeRequiredIdentifier(rawStudentId, "studentId");
        String cleanCourseCode = sanitizeRequiredIdentifier(rawCourseCode, "courseCode");
        try {
            return attendanceRepository.findByStudentAndCourse(cleanStudentId, cleanCourseCode)
                    .stream()
                    .map(AttendanceResponse::from)
                    .toList();
        } finally {
            double elapsedMs = toMillis(System.nanoTime() - startNanos);
            log.info("op=searchByStudentAndCourse elapsedMs={} withinBudget={}",
                    formatMs(elapsedMs), elapsedMs <= properties.queryBudgetMs());
        }
    }

    /**
     * Persists attendance records in bounded batches configured by {@code attendance.batch-size}.
     * Null or empty lists short-circuit with zero repository interactions.
     */
    @Transactional
    public BatchIngestResult saveBatch(List<AttendanceRecord> records) {
        if (records == null || records.isEmpty()) {
            log.info("op=saveBatch status=empty totalReceived=0 batchCount=0 elapsedMs=0.000");
            return BatchIngestResult.empty();
        }

        int total = records.size();
        for (int i = 0; i < total; i++) {
            AttendanceRecord candidate = records.get(i);
            if (candidate == null) {
                throw new InvalidAttendanceInputException("Batch contains null record at index " + i);
            }
        }

        int batchSize = properties.batchSize();
        int batchCount = 0;
        int persistedCount = 0;
        long totalStartNanos = System.nanoTime();

        for (int start = 0; start < total; start += batchSize) {
            int end = Math.min(start + batchSize, total);
            List<AttendanceRecord> sanitizedChunk = new ArrayList<>(end - start);

            for (int i = start; i < end; i++) {
                AttendanceRecord raw = records.get(i);
                sanitizedChunk.add(sanitizeRecord(raw));
            }

            long batchStartNanos = System.nanoTime();
            List<AttendanceRecord> savedChunk = attendanceRepository.saveAll(sanitizedChunk);
            long batchElapsedNanos = System.nanoTime() - batchStartNanos;
            double batchElapsedMs = toMillis(batchElapsedNanos);

            batchCount++;
            persistedCount += savedChunk == null ? 0 : savedChunk.size();

            if (batchElapsedMs > properties.batchFlushBudgetMs()) {
                log.warn("op=saveBatchChunk batchIndex={} size={} elapsedMs={} budgetMs={} exceeded=true",
                        batchCount, sanitizedChunk.size(), formatMs(batchElapsedMs), properties.batchFlushBudgetMs());
            } else {
                log.debug("op=saveBatchChunk batchIndex={} size={} elapsedMs={} exceeded=false",
                        batchCount, sanitizedChunk.size(), formatMs(batchElapsedMs));
            }
        }

        long totalElapsedNanos = System.nanoTime() - totalStartNanos;
        double totalElapsedMs = toMillis(totalElapsedNanos);
        boolean withinBudget = totalElapsedMs <= properties.seedBudgetMs();

        log.info("op=saveBatch totalReceived={} totalPersisted={} batchCount={} elapsedMs={} budgetMs={} withinBudget={}",
                total, persistedCount, batchCount, formatMs(totalElapsedMs), properties.seedBudgetMs(), withinBudget);

        return new BatchIngestResult(total, persistedCount, batchCount, totalElapsedNanos, totalElapsedMs, withinBudget);
    }

    /**
     * Generates a deterministic synthetic attendance dataset for load/timing verification.
     */
    public List<AttendanceRecord> buildSyntheticDataset(int count) {
        if (count <= 0) {
            return List.of();
        }
        List<AttendanceRecord> records = new ArrayList<>(count);
        AttendanceStatus[] statuses = AttendanceStatus.values();
        LocalDate baseDate = LocalDate.of(2026, 1, 5);
        Instant now = Instant.parse("2026-01-05T09:00:00Z");

        for (int i = 0; i < count; i++) {
            String studentId = "STU-" + String.format("%06d", (i % 6_000) + 1);
            String courseCode = "CS-" + (101 + (i % 12));
            LocalDate sessionDate = baseDate.plusDays(i % 90);
            AttendanceStatus status = statuses[i % statuses.length];
            String notes = (i % 5 == 0) ? "Verified via kiosk check-in" : "";
            records.add(new AttendanceRecord(studentId, courseCode, sessionDate, status, notes, now));
        }
        return records;
    }

    /**
     * Strips control/format characters, trims/collapses whitespace, clamps to {@code maxQueryLength},
     * and rejects values that are null or become empty after hygiene.
     */
    public String sanitizeRequiredIdentifier(String rawValue, String fieldName) {
        if (rawValue == null) {
            throw new InvalidAttendanceInputException(fieldName + " must not be null");
        }
        String sanitized = sanitizeCore(rawValue, properties.maxQueryLength());
        if (sanitized.isEmpty()) {
            throw new InvalidAttendanceInputException(fieldName + " must not be blank after sanitization");
        }
        return sanitized;
    }

    public String sanitizeOptionalText(String rawValue, int maxLength) {
        if (rawValue == null) {
            return "";
        }
        return sanitizeCore(rawValue, maxLength);
    }

    private AttendanceRecord sanitizeRecord(AttendanceRecord raw) {
        String studentId = sanitizeRequiredIdentifier(raw.getStudentId(), "studentId");
        String courseCode = sanitizeRequiredIdentifier(raw.getCourseCode(), "courseCode");
        String notes = sanitizeOptionalText(raw.getNotes(), properties.maxNotesLength());
        if (raw.getSessionDate() == null || raw.getStatus() == null) {
            throw new InvalidAttendanceInputException("sessionDate and status are required for batch persistence");
        }
        Instant recordedAt = raw.getRecordedAt() == null ? Instant.now() : raw.getRecordedAt();
        AttendanceRecord clean = new AttendanceRecord(
                studentId,
                courseCode,
                raw.getSessionDate(),
                raw.getStatus(),
                notes,
                recordedAt
        );
        clean.setId(raw.getId());
        return clean;
    }

    private String sanitizeCore(String value, int maxLength) {
        String stripped = CONTROL_AND_FORMAT_CHARS.matcher(value).replaceAll("");
        String normalized = COLLAPSE_WHITESPACE.matcher(stripped).replaceAll(" ").trim();
        if (normalized.length() > maxLength) {
            return normalized.substring(0, maxLength).trim();
        }
        return normalized;
    }

    private double toMillis(long nanos) {
        return nanos / NANOS_PER_MILLISECOND;
    }

    private String formatMs(double ms) {
        return String.format("%.3f", ms);
    }
}
