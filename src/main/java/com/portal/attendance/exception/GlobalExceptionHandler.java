package com.portal.attendance.exception;

import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.net.URI;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Centralized, non-leaking RFC 7807 ProblemDetail exception handler.
 * Never exposes stack traces, SQL fragments, internal class names, or raw attacker input.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(InvalidAttendanceInputException.class)
    public ResponseEntity<ProblemDetail> handleInvalidInput(InvalidAttendanceInputException ex) {
        String correlationId = newCorrelationId();
        log.warn("Rejected invalid attendance input correlationId={} reason={}",
                correlationId, sanitizeForLog(ex.getMessage()));

        ProblemDetail problem = buildProblem(
                HttpStatus.BAD_REQUEST,
                "Invalid Request",
                "The attendance request contains invalid or blank input.",
                "https://portal.example/errors/invalid-input",
                correlationId
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(problem);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> handleValidation(MethodArgumentNotValidException ex) {
        String correlationId = newCorrelationId();
        List<String> invalidFields = ex.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField())
                .distinct()
                .sorted()
                .toList();
        log.warn("Bean validation failed correlationId={} fields={}", correlationId, invalidFields);

        ProblemDetail problem = buildProblem(
                HttpStatus.BAD_REQUEST,
                "Validation Failed",
                "One or more request fields failed validation.",
                "https://portal.example/errors/validation-failed",
                correlationId
        );
        problem.setProperty("invalidFields", invalidFields);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(problem);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ProblemDetail> handleConstraintViolation(ConstraintViolationException ex) {
        String correlationId = newCorrelationId();
        log.warn("Constraint violation correlationId={} violationCount={}",
                correlationId, ex.getConstraintViolations().size());

        ProblemDetail problem = buildProblem(
                HttpStatus.BAD_REQUEST,
                "Validation Failed",
                "One or more request parameters failed validation.",
                "https://portal.example/errors/validation-failed",
                correlationId
        );
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(problem);
    }

    @ExceptionHandler(AttendanceNotFoundException.class)
    public ResponseEntity<ProblemDetail> handleNotFound(AttendanceNotFoundException ex) {
        String correlationId = newCorrelationId();
        log.info("Attendance record not found correlationId={}", correlationId);

        ProblemDetail problem = buildProblem(
                HttpStatus.NOT_FOUND,
                "Resource Not Found",
                "The requested attendance record was not found.",
                "https://portal.example/errors/not-found",
                correlationId
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(problem);
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<ProblemDetail> handleDataAccess(DataAccessException ex) {
        String correlationId = newCorrelationId();
        log.error("Database access failure correlationId={}", correlationId, ex);

        ProblemDetail problem = buildProblem(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Service Temporarily Unavailable",
                "Attendance storage is temporarily unavailable. Reference the correlation ID if this persists.",
                "https://portal.example/errors/storage-unavailable",
                correlationId
        );
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(problem);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
        String correlationId = newCorrelationId();
        log.error("Unhandled exception correlationId={}", correlationId, ex);

        ProblemDetail problem = buildProblem(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "Internal Server Error",
                "An unexpected error occurred. Reference the correlation ID when contacting support.",
                "https://portal.example/errors/internal-error",
                correlationId
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(problem);
    }

    private ProblemDetail buildProblem(
            HttpStatus status,
            String title,
            String detail,
            String typeUri,
            String correlationId
    ) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setType(URI.create(typeUri));
        problem.setProperty("correlationId", correlationId);
        problem.setProperty("timestamp", Instant.now().toString());
        return problem;
    }

    private String newCorrelationId() {
        return UUID.randomUUID().toString();
    }

    private String sanitizeForLog(String value) {
        if (value == null) {
            return "null";
        }
        return value.replaceAll("[\\r\\n\\t]", "_");
    }
}
