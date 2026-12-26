package com.portal.attendance;

import com.portal.attendance.config.AttendanceProperties;
import com.portal.attendance.dto.AttendanceRequest;
import com.portal.attendance.dto.BatchIngestResult;
import com.portal.attendance.exception.AttendanceNotFoundException;
import com.portal.attendance.exception.GlobalExceptionHandler;
import com.portal.attendance.exception.InvalidAttendanceInputException;
import com.portal.attendance.model.AttendanceRecord;
import com.portal.attendance.model.AttendanceStatus;
import com.portal.attendance.repository.AttendanceRepository;
import com.portal.attendance.service.AttendanceService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.QueryTimeoutException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("Attendance Edge-Case & Non-Leaking Error Tests")
class AttendanceEdgeCaseTest {

    @Mock
    private AttendanceRepository attendanceRepository;

    private AttendanceService service;
    private GlobalExceptionHandler exceptionHandler;

    @BeforeEach
    void setUp() {
        AttendanceProperties properties = new AttendanceProperties(
                60_000,
                1_000,
                64,
                256,
                5_000L,
                250L,
                200L
        );
        service = new AttendanceService(attendanceRepository, properties);
        exceptionHandler = new GlobalExceptionHandler();
    }

    @ParameterizedTest(name = "Rejects invalid studentId: [{0}]")
    @NullAndEmptySource
    @ValueSource(strings = {"   ", "\t\r\n", "\u0000\u0007\u001F\u007F", "\u200B\u202E"})
    @DisplayName("Rejects null, blank, whitespace-only, and control-char-only student IDs")
    void findByStudentId_nullBlankOrControlOnly_throwsInvalidInput(String invalidId) {
        assertThatThrownBy(() -> service.findByStudentId(invalidId))
                .isInstanceOf(InvalidAttendanceInputException.class)
                .hasMessageContaining("studentId");

        verifyNoInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Rejects null attendance request without calling repository")
    void recordAttendance_nullRequest_throwsInvalidInput() {
        assertThatThrownBy(() -> service.recordAttendance(null))
                .isInstanceOf(InvalidAttendanceInputException.class);

        verifyNoInteractions(attendanceRepository);
    }

    @ParameterizedTest(name = "Rejects invalid record ID: {0}")
    @ValueSource(longs = {0L, -1L, -999L})
    @DisplayName("Rejects non-positive lookup IDs before touching repository")
    void findById_nonPositiveId_throwsInvalidInput(long invalidId) {
        assertThatThrownBy(() -> service.findById(invalidId))
                .isInstanceOf(InvalidAttendanceInputException.class);

        verifyNoInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Rejects null lookup ID before touching repository")
    void findById_nullId_throwsInvalidInput() {
        assertThatThrownBy(() -> service.findById(null))
                .isInstanceOf(InvalidAttendanceInputException.class);

        verifyNoInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Missing record raises AttendanceNotFoundException")
    void findById_missingRecord_throwsNotFound() {
        when(attendanceRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.findById(404L))
                .isInstanceOf(AttendanceNotFoundException.class)
                .hasMessage("Attendance record not found");

        verify(attendanceRepository).findById(404L);
        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Oversized studentId and notes are strictly clamped to configured lengths")
    void recordAttendance_oversizedStrings_areClampedSafely() {
        String hugeStudentId = "S".repeat(500);
        String hugeCourseCode = "C".repeat(400);
        String hugeNotes = "N".repeat(5_000);

        AttendanceRequest request = new AttendanceRequest(
                hugeStudentId,
                hugeCourseCode,
                LocalDate.of(2026, 3, 1),
                AttendanceStatus.EXCUSED,
                hugeNotes
        );

        when(attendanceRepository.save(any(AttendanceRecord.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        service.recordAttendance(request);

        ArgumentCaptor<AttendanceRecord> captor = ArgumentCaptor.forClass(AttendanceRecord.class);
        verify(attendanceRepository).save(captor.capture());

        assertThat(captor.getValue().getStudentId()).hasSize(64);
        assertThat(captor.getValue().getCourseCode()).hasSize(64);
        assertThat(captor.getValue().getNotes()).hasSize(256);
        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Empty batch returns zeroed result with zero repository interactions")
    void saveBatch_emptyList_returnsZeroedResult() {
        BatchIngestResult result = service.saveBatch(List.of());

        assertThat(result.totalReceived()).isZero();
        assertThat(result.totalPersisted()).isZero();
        assertThat(result.batchCount()).isZero();
        assertThat(result.withinBudget()).isTrue();

        verifyNoInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Null batch returns zeroed result with zero repository interactions")
    void saveBatch_nullList_returnsZeroedResult() {
        BatchIngestResult result = service.saveBatch(null);

        assertThat(result).isEqualTo(BatchIngestResult.empty());
        verifyNoInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Batch containing a null element fails fast before calling repository")
    void saveBatch_containsNullElement_throwsBeforePersistence() {
        List<AttendanceRecord> records = new ArrayList<>();
        records.add(new AttendanceRecord(
                "STU-0001", "CS-101", LocalDate.of(2026, 1, 10),
                AttendanceStatus.PRESENT, "", Instant.now()
        ));
        records.add(null);

        assertThatThrownBy(() -> service.saveBatch(records))
                .isInstanceOf(InvalidAttendanceInputException.class)
                .hasMessageContaining("index 1");

        verifyNoInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("GlobalExceptionHandler returns non-leaking 400 ProblemDetail")
    void exceptionHandler_invalidInput_returnsSafe400() {
        ResponseEntity<ProblemDetail> response = exceptionHandler.handleInvalidInput(
                new InvalidAttendanceInputException("studentId=DROP TABLE students;\r\nFORGED")
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getDetail()).doesNotContain("DROP TABLE");
        assertThat(response.getBody().getProperties()).containsKeys("correlationId", "timestamp");
    }

    @Test
    @DisplayName("GlobalExceptionHandler returns non-leaking 404 ProblemDetail")
    void exceptionHandler_notFound_returnsSafe404() {
        ResponseEntity<ProblemDetail> response = exceptionHandler.handleNotFound(
                new AttendanceNotFoundException("internal_record_pk=98123")
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getDetail())
                .isEqualTo("The requested attendance record was not found.")
                .doesNotContain("98123");
    }

    @Test
    @DisplayName("GlobalExceptionHandler returns non-leaking 503 ProblemDetail on DataAccessException")
    void exceptionHandler_dataAccess_hidesSqlDetails() {
        ResponseEntity<ProblemDetail> response = exceptionHandler.handleDataAccess(
                new QueryTimeoutException("JDBC timeout on SELECT * FROM attendance_records WHERE secret='abc'")
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getDetail())
                .doesNotContain("JDBC")
                .doesNotContain("SELECT")
                .doesNotContain("secret");
        assertThat(response.getBody().getProperties()).containsKey("correlationId");
    }

    @Test
    @DisplayName("GlobalExceptionHandler returns non-leaking 500 ProblemDetail on unexpected exception")
    void exceptionHandler_unexpected_hidesStackAndSecrets() {
        ResponseEntity<ProblemDetail> response = exceptionHandler.handleUnexpected(
                new IllegalStateException("jdbc:postgresql://prod-db/app password=supersecret")
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().getDetail())
                .doesNotContain("postgresql")
                .doesNotContain("supersecret")
                .doesNotContain("IllegalStateException");
        assertThat(response.getBody().getProperties()).containsKeys("correlationId", "timestamp");
    }

    @Test
    @DisplayName("Rejects batch-size larger than dataset-size in AttendanceProperties")
    void properties_batchExceedsDataset_throwsIllegalArgument() {
        assertThatThrownBy(() -> new AttendanceProperties(100, 500, 64, 256, 5_000L, 250L, 200L))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("batch-size");
    }
}
