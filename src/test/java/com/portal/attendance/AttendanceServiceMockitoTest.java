package com.portal.attendance;

import com.portal.attendance.config.AttendanceProperties;
import com.portal.attendance.dto.AttendanceRequest;
import com.portal.attendance.dto.AttendanceResponse;
import com.portal.attendance.dto.BatchIngestResult;
import com.portal.attendance.model.AttendanceRecord;
import com.portal.attendance.model.AttendanceStatus;
import com.portal.attendance.repository.AttendanceRepository;
import com.portal.attendance.service.AttendanceService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@DisplayName("AttendanceService Mockito Unit Tests")
class AttendanceServiceMockitoTest {

    private static final int DATASET_SIZE = 60_000;
    private static final int BATCH_SIZE = 1_000;
    private static final int MAX_QUERY_LENGTH = 64;
    private static final int MAX_NOTES_LENGTH = 256;
    private static final long SEED_BUDGET_MS = 5_000L;
    private static final long QUERY_BUDGET_MS = 250L;
    private static final long BATCH_FLUSH_BUDGET_MS = 200L;

    @Mock
    private AttendanceRepository attendanceRepository;

    @Captor
    private ArgumentCaptor<List<AttendanceRecord>> batchCaptor;

    @Captor
    private ArgumentCaptor<AttendanceRecord> recordCaptor;

    @Captor
    private ArgumentCaptor<String> queryCaptor;

    private AttendanceProperties properties;
    private AttendanceService service;

    @BeforeEach
    void setUp() {
        properties = new AttendanceProperties(
                DATASET_SIZE,
                BATCH_SIZE,
                MAX_QUERY_LENGTH,
                MAX_NOTES_LENGTH,
                SEED_BUDGET_MS,
                QUERY_BUDGET_MS,
                BATCH_FLUSH_BUDGET_MS
        );
        service = new AttendanceService(attendanceRepository, properties);
    }

    @Test
    @DisplayName("60,000-record batched ingest splits into 60 batches of 1,000 within seed budget")
    void saveBatch_60000Records_persistsIn60BatchesWithinTimingBudget() {
        List<AttendanceRecord> dataset = service.buildSyntheticDataset(properties.datasetSize());
        when(attendanceRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        long startNanos = System.nanoTime();
        BatchIngestResult result = service.saveBatch(dataset);
        double elapsedMs = (System.nanoTime() - startNanos) / 1_000_000.0;

        assertThat(result.totalReceived()).isEqualTo(DATASET_SIZE);
        assertThat(result.totalPersisted()).isEqualTo(DATASET_SIZE);
        assertThat(result.batchCount()).isEqualTo(DATASET_SIZE / BATCH_SIZE);
        assertThat(result.withinBudget()).isTrue();
        assertThat(elapsedMs).isLessThanOrEqualTo(properties.seedBudgetMs());

        verify(attendanceRepository, times(60)).saveAll(batchCaptor.capture());
        List<List<AttendanceRecord>> capturedBatches = batchCaptor.getAllValues();
        assertThat(capturedBatches).hasSize(60);
        assertThat(capturedBatches).allSatisfy(batch -> assertThat(batch).hasSize(BATCH_SIZE));

        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("Uneven batch tail flushes exact remainder size without padding")
    void saveBatch_unevenTail_persistsExactRemainderBatch() {
        List<AttendanceRecord> dataset = service.buildSyntheticDataset(2_350);
        when(attendanceRepository.saveAll(anyList())).thenAnswer(invocation -> invocation.getArgument(0));

        BatchIngestResult result = service.saveBatch(dataset);

        assertThat(result.totalReceived()).isEqualTo(2_350);
        assertThat(result.totalPersisted()).isEqualTo(2_350);
        assertThat(result.batchCount()).isEqualTo(3);

        verify(attendanceRepository, times(3)).saveAll(batchCaptor.capture());
        assertThat(batchCaptor.getAllValues())
                .extracting(List::size)
                .containsExactly(1_000, 1_000, 350);

        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("recordAttendance strips control/BiDi chars and trims whitespace before save")
    void recordAttendance_sanitizesControlCharsAndTrimsBeforeSave() {
        AttendanceRequest dirtyRequest = new AttendanceRequest(
                "  \u0000STU-0042\r\n\t\u007F\u202E  ",
                "\u0007  CS-204\t ",
                LocalDate.of(2026, 2, 10),
                AttendanceStatus.PRESENT,
                "Arrived\u0000  on\r\n\ttime \u200B  "
        );

        when(attendanceRepository.save(any(AttendanceRecord.class))).thenAnswer(invocation -> {
            AttendanceRecord saved = invocation.getArgument(0);
            saved.setId(42L);
            return saved;
        });

        AttendanceResponse response = service.recordAttendance(dirtyRequest);

        verify(attendanceRepository, times(1)).save(recordCaptor.capture());
        AttendanceRecord persisted = recordCaptor.getValue();

        assertThat(persisted.getStudentId()).isEqualTo("STU-0042");
        assertThat(persisted.getCourseCode()).isEqualTo("CS-204");
        assertThat(persisted.getNotes()).isEqualTo("Arrived on time");
        assertThat(persisted.getStatus()).isEqualTo(AttendanceStatus.PRESENT);
        assertThat(response.id()).isEqualTo(42L);

        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("findByStudentId clamps oversized query to 64 chars within query budget")
    void findByStudentId_clampsOversizedQueryAndStaysWithinQueryBudget() {
        String oversizedQuery = "  " + "A".repeat(200) + "\r\n  ";
        when(attendanceRepository.findByStudentIdOrderBySessionDateDesc(any(String.class)))
                .thenReturn(List.of());

        long startNanos = System.nanoTime();
        List<AttendanceResponse> responses = service.findByStudentId(oversizedQuery);
        double elapsedMs = (System.nanoTime() - startNanos) / 1_000_000.0;

        assertThat(responses).isEmpty();
        assertThat(elapsedMs).isLessThanOrEqualTo(properties.queryBudgetMs());

        verify(attendanceRepository).findByStudentIdOrderBySessionDateDesc(queryCaptor.capture());
        assertThat(queryCaptor.getValue()).hasSize(MAX_QUERY_LENGTH).isEqualTo("A".repeat(MAX_QUERY_LENGTH));

        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("findById returns mapped AttendanceResponse when record exists")
    void findById_whenPresent_returnsMappedResponse() {
        AttendanceRecord existing = new AttendanceRecord(
                "STU-0001",
                "CS-101",
                LocalDate.of(2026, 1, 12),
                AttendanceStatus.LATE,
                "Bus delay",
                Instant.parse("2026-01-12T08:15:00Z")
        );
        existing.setId(99L);
        when(attendanceRepository.findById(99L)).thenReturn(Optional.of(existing));

        AttendanceResponse response = service.findById(99L);

        assertThat(response.id()).isEqualTo(99L);
        assertThat(response.studentId()).isEqualTo("STU-0001");
        assertThat(response.courseCode()).isEqualTo("CS-101");
        assertThat(response.status()).isEqualTo(AttendanceStatus.LATE);

        verify(attendanceRepository).findById(99L);
        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("searchByStudentAndCourse passes sanitized tokens to parameterized query")
    void searchByStudentAndCourse_usesSanitizedParameters() {
        when(attendanceRepository.findByStudentAndCourse(any(String.class), any(String.class)))
                .thenReturn(List.of());

        service.searchByStudentAndCourse("  STU-777\u0000 ", "\tCS-301\n");

        ArgumentCaptor<String> studentCaptor = ArgumentCaptor.forClass(String.class);
        ArgumentCaptor<String> courseCaptor = ArgumentCaptor.forClass(String.class);
        verify(attendanceRepository).findByStudentAndCourse(studentCaptor.capture(), courseCaptor.capture());

        assertThat(studentCaptor.getValue()).isEqualTo("STU-777");
        assertThat(courseCaptor.getValue()).isEqualTo("CS-301");
        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("saveBatch reports actual persisted count returned by repository")
    void saveBatch_whenRepositoryReturnsShortList_reportsPersistedCountAccurately() {
        List<AttendanceRecord> dataset = service.buildSyntheticDataset(10);
        when(attendanceRepository.saveAll(anyList())).thenReturn(dataset.subList(0, 7));

        BatchIngestResult result = service.saveBatch(dataset);

        assertThat(result.totalReceived()).isEqualTo(10);
        assertThat(result.totalPersisted()).isEqualTo(7);
        assertThat(result.batchCount()).isEqualTo(1);

        verify(attendanceRepository).saveAll(batchCaptor.capture());
        assertThat(batchCaptor.getValue()).hasSize(10);
        verifyNoMoreInteractions(attendanceRepository);
    }

    @Test
    @DisplayName("AttendanceProperties enforces configured bounds without repository interactions")
    void propertiesConfiguration_matchesExternalizedDefaults() {
        assertThat(properties.datasetSize()).isEqualTo(60_000);
        assertThat(properties.batchSize()).isEqualTo(1_000);
        assertThat(properties.maxQueryLength()).isEqualTo(64);
        assertThat(properties.maxNotesLength()).isEqualTo(256);
        assertThat(properties.seedBudgetMs()).isEqualTo(5_000L);
        assertThat(properties.queryBudgetMs()).isEqualTo(250L);
        assertThat(properties.batchFlushBudgetMs()).isEqualTo(200L);

        verifyNoInteractions(attendanceRepository);
    }
}
