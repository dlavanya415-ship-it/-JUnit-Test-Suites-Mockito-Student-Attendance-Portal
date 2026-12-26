import pomXml from '../../pom.xml?raw';
import runSh from '../../run.sh?raw';
import ciYml from '../../.github/workflows/ci.yml?raw';
import readmeMd from '../../README.md?raw';
import applicationYml from '../main/resources/application.yml?raw';
import appJava from '../main/java/com/portal/attendance/AttendancePortalApplication.java?raw';
import propertiesJava from '../main/java/com/portal/attendance/config/AttendanceProperties.java?raw';
import statusJava from '../main/java/com/portal/attendance/model/AttendanceStatus.java?raw';
import recordJava from '../main/java/com/portal/attendance/model/AttendanceRecord.java?raw';
import requestJava from '../main/java/com/portal/attendance/dto/AttendanceRequest.java?raw';
import responseJava from '../main/java/com/portal/attendance/dto/AttendanceResponse.java?raw';
import batchResultJava from '../main/java/com/portal/attendance/dto/BatchIngestResult.java?raw';
import notFoundExJava from '../main/java/com/portal/attendance/exception/AttendanceNotFoundException.java?raw';
import invalidExJava from '../main/java/com/portal/attendance/exception/InvalidAttendanceInputException.java?raw';
import globalExHandlerJava from '../main/java/com/portal/attendance/exception/GlobalExceptionHandler.java?raw';
import repositoryJava from '../main/java/com/portal/attendance/repository/AttendanceRepository.java?raw';
import serviceJava from '../main/java/com/portal/attendance/service/AttendanceService.java?raw';
import controllerJava from '../main/java/com/portal/attendance/controller/AttendanceController.java?raw';
import suiteJava from '../test/java/com/portal/attendance/AttendanceTestSuite.java?raw';
import mockitoTestJava from '../test/java/com/portal/attendance/AttendanceServiceMockitoTest.java?raw';
import edgeTestJava from '../test/java/com/portal/attendance/AttendanceEdgeCaseTest.java?raw';

export type FileCategory = 'Test Suite' | 'Core Service' | 'Configuration' | 'CI & Script' | 'Docs';

export interface ProjectFile {
  path: string;
  name: string;
  category: FileCategory;
  language: 'java' | 'yaml' | 'xml' | 'bash' | 'markdown';
  summary: string;
  content: string;
  executable?: boolean;
}

export const PROJECT_FILES: ProjectFile[] = [
  {
    path: 'src/test/java/com/portal/attendance/AttendanceTestSuite.java',
    name: 'AttendanceTestSuite.java',
    category: 'Test Suite',
    language: 'java',
    summary: 'JUnit 5 @Suite runner grouping Mockito unit and edge-case test classes.',
    content: suiteJava,
  },
  {
    path: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    name: 'AttendanceServiceMockitoTest.java',
    category: 'Test Suite',
    language: 'java',
    summary: 'Mockito unit tests with ArgumentCaptor, verifyNoMoreInteractions, and 60k batch timing.',
    content: mockitoTestJava,
  },
  {
    path: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    name: 'AttendanceEdgeCaseTest.java',
    category: 'Test Suite',
    language: 'java',
    summary: 'Parameterized edge-case suite covering invalid IDs, oversized strings, empty batches, and safe errors.',
    content: edgeTestJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/service/AttendanceService.java',
    name: 'AttendanceService.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Input hygiene, bounded batch persistence, and System.nanoTime() timing logs.',
    content: serviceJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/exception/GlobalExceptionHandler.java',
    name: 'GlobalExceptionHandler.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Non-leaking RFC 7807 ProblemDetail handler with correlation IDs and log sanitization.',
    content: globalExHandlerJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/repository/AttendanceRepository.java',
    name: 'AttendanceRepository.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Spring Data JPA repository using strictly parameterized derived and JPQL queries.',
    content: repositoryJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/controller/AttendanceController.java',
    name: 'AttendanceController.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Thin REST adapter exposing /api/v1/attendance with Bean Validation.',
    content: controllerJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/model/AttendanceRecord.java',
    name: 'AttendanceRecord.java',
    category: 'Core Service',
    language: 'java',
    summary: 'JPA entity with pooled SEQUENCE generator (allocationSize=1000) for JDBC batching.',
    content: recordJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/model/AttendanceStatus.java',
    name: 'AttendanceStatus.java',
    category: 'Core Service',
    language: 'java',
    summary: 'AttendanceStatus enum (PRESENT, ABSENT, LATE, EXCUSED).',
    content: statusJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/dto/AttendanceRequest.java',
    name: 'AttendanceRequest.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Validated inbound Java 21 record DTO.',
    content: requestJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/dto/AttendanceResponse.java',
    name: 'AttendanceResponse.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Outbound DTO mapper keeping JPA entities private.',
    content: responseJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/dto/BatchIngestResult.java',
    name: 'BatchIngestResult.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Batch count, nanosecond elapsed time, and budget flag summary.',
    content: batchResultJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/exception/AttendanceNotFoundException.java',
    name: 'AttendanceNotFoundException.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Domain exception mapped to safe 404 ProblemDetail.',
    content: notFoundExJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/exception/InvalidAttendanceInputException.java',
    name: 'InvalidAttendanceInputException.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Domain exception mapped to safe 400 ProblemDetail.',
    content: invalidExJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/AttendancePortalApplication.java',
    name: 'AttendancePortalApplication.java',
    category: 'Core Service',
    language: 'java',
    summary: 'Spring Boot entry point enabling AttendanceProperties.',
    content: appJava,
  },
  {
    path: 'src/main/java/com/portal/attendance/config/AttendanceProperties.java',
    name: 'AttendanceProperties.java',
    category: 'Configuration',
    language: 'java',
    summary: 'Validated @ConfigurationProperties record binding attendance.* YAML settings.',
    content: propertiesJava,
  },
  {
    path: 'src/main/resources/application.yml',
    name: 'application.yml',
    category: 'Configuration',
    language: 'yaml',
    summary: 'Externalized dataset size, batch size, length clamps, timing budgets, and safe errors.',
    content: applicationYml,
  },
  {
    path: 'pom.xml',
    name: 'pom.xml',
    category: 'Configuration',
    language: 'xml',
    summary: 'Maven build for Java 21, Spring Boot 3.4.3, JUnit 5 @Suite, Mockito 5, and Surefire.',
    content: pomXml,
  },
  {
    path: '.github/workflows/ci.yml',
    name: 'ci.yml',
    category: 'CI & Script',
    language: 'yaml',
    summary: 'GitHub Actions workflow running on every push with Temurin JDK 21 and Maven cache.',
    content: ciYml,
  },
  {
    path: 'run.sh',
    name: 'run.sh',
    category: 'CI & Script',
    language: 'bash',
    summary: 'One-command script running AttendanceTestSuite and packaging the JAR.',
    content: runSh,
    executable: true,
  },
  {
    path: 'README.md',
    name: 'README.md',
    category: 'Docs',
    language: 'markdown',
    summary: 'Measured timings, design notes, security check, and trade-offs report.',
    content: readmeMd,
  },
];

export interface TestCaseSpec {
  id: string;
  suiteClass: 'AttendanceServiceMockitoTest' | 'AttendanceEdgeCaseTest';
  category: 'Mockito Unit' | 'Edge Cases' | 'Error Handler';
  methodName: string;
  title: string;
  assertions: string[];
  mockitoTools: string;
  filePath: string;
  snippet: string;
}

export const TEST_CASES: TestCaseSpec[] = [
  {
    id: 'm1',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'saveBatch_60000Records_persistsIn60BatchesWithinTimingBudget',
    title: '60,000-record batched ingest splits into 60 batches of 1,000 within budget',
    assertions: [
      'totalReceived == 60,000 and totalPersisted == 60,000',
      'batchCount == 60 and elapsedMs <= 5,000 ms',
      'Every captured batch contains exactly 1,000 records',
      'verifyNoMoreInteractions(attendanceRepository)',
    ],
    mockitoTools: '@Mock · ArgumentCaptor · times(60) · verifyNoMoreInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `List<AttendanceRecord> dataset = service.buildSyntheticDataset(properties.datasetSize());
when(attendanceRepository.saveAll(anyList())).thenAnswer(inv -> inv.getArgument(0));

BatchIngestResult result = service.saveBatch(dataset);

assertThat(result.totalPersisted()).isEqualTo(60_000);
assertThat(result.batchCount()).isEqualTo(60);
assertThat(result.withinBudget()).isTrue();
verify(attendanceRepository, times(60)).saveAll(batchCaptor.capture());
verifyNoMoreInteractions(attendanceRepository);`,
  },
  {
    id: 'm2',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'saveBatch_unevenTail_persistsExactRemainderBatch',
    title: 'Uneven batch tail flushes exact remainder without padding',
    assertions: [
      '2,350 records split into exactly 3 saveAll invocations',
      'Captured batch sizes are [1000, 1000, 350]',
      'verifyNoMoreInteractions(attendanceRepository)',
    ],
    mockitoTools: '@Mock · ArgumentCaptor · times(3)',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `BatchIngestResult result = service.saveBatch(service.buildSyntheticDataset(2_350));

verify(attendanceRepository, times(3)).saveAll(batchCaptor.capture());
assertThat(batchCaptor.getAllValues())
        .extracting(List::size)
        .containsExactly(1_000, 1_000, 350);`,
  },
  {
    id: 'm3',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'recordAttendance_sanitizesControlCharsAndTrimsBeforeSave',
    title: 'Strips ASCII control and Unicode BiDi characters before persistence',
    assertions: [
      'studentId cleaned from "\\u0000STU-0042\\r\\n\\t\\u007F\\u202E" to "STU-0042"',
      'courseCode cleaned from "\\u0007  CS-204\\t " to "CS-204"',
      'notes collapsed to "Arrived on time"',
    ],
    mockitoTools: '@Mock · ArgumentCaptor<AttendanceRecord>',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `verify(attendanceRepository, times(1)).save(recordCaptor.capture());
AttendanceRecord persisted = recordCaptor.getValue();

assertThat(persisted.getStudentId()).isEqualTo("STU-0042");
assertThat(persisted.getCourseCode()).isEqualTo("CS-204");
assertThat(persisted.getNotes()).isEqualTo("Arrived on time");`,
  },
  {
    id: 'm4',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'findByStudentId_clampsOversizedQueryAndStaysWithinQueryBudget',
    title: 'Clamps 200-char padded query to 64 chars within 250 ms budget',
    assertions: [
      'Captured repository argument has length 64',
      'Elapsed duration <= queryBudgetMs (250 ms)',
      'verifyNoMoreInteractions(attendanceRepository)',
    ],
    mockitoTools: '@Mock · ArgumentCaptor<String>',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `String oversizedQuery = "  " + "A".repeat(200) + "\\r\\n  ";
List<AttendanceResponse> responses = service.findByStudentId(oversizedQuery);

verify(attendanceRepository).findByStudentIdOrderBySessionDateDesc(queryCaptor.capture());
assertThat(queryCaptor.getValue()).hasSize(64).isEqualTo("A".repeat(64));`,
  },
  {
    id: 'm5',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'findById_whenPresent_returnsMappedResponse',
    title: 'Maps existing entity to immutable AttendanceResponse DTO',
    assertions: ['Returns id=99, studentId="STU-0001", status=LATE', 'verifyNoMoreInteractions(attendanceRepository)'],
    mockitoTools: '@Mock · verify · verifyNoMoreInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `when(attendanceRepository.findById(99L)).thenReturn(Optional.of(existing));
AttendanceResponse response = service.findById(99L);

assertThat(response.id()).isEqualTo(99L);
assertThat(response.status()).isEqualTo(AttendanceStatus.LATE);`,
  },
  {
    id: 'm6',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'searchByStudentAndCourse_usesSanitizedParameters',
    title: 'Passes sanitized parameters to parameterized JPQL query',
    assertions: ['Strips null bytes and tabs from both studentId and courseCode'],
    mockitoTools: '@Mock · ArgumentCaptor<String>',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `service.searchByStudentAndCourse("  STU-777\\u0000 ", "\\tCS-301\\n");
verify(attendanceRepository).findByStudentAndCourse(studentCaptor.capture(), courseCaptor.capture());
assertThat(studentCaptor.getValue()).isEqualTo("STU-777");
assertThat(courseCaptor.getValue()).isEqualTo("CS-301");`,
  },
  {
    id: 'm7',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'saveBatch_whenRepositoryReturnsShortList_reportsPersistedCountAccurately',
    title: 'Reports persisted count from repository return values',
    assertions: ['totalReceived == 10, totalPersisted == 7, batchCount == 1'],
    mockitoTools: '@Mock · ArgumentCaptor',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `when(attendanceRepository.saveAll(anyList())).thenReturn(dataset.subList(0, 7));
BatchIngestResult result = service.saveBatch(dataset);
assertThat(result.totalReceived()).isEqualTo(10);
assertThat(result.totalPersisted()).isEqualTo(7);`,
  },
  {
    id: 'm8',
    suiteClass: 'AttendanceServiceMockitoTest',
    category: 'Mockito Unit',
    methodName: 'propertiesConfiguration_matchesExternalizedDefaults',
    title: 'Verifies bound AttendanceProperties budgets with zero DB calls',
    assertions: ['datasetSize=60000, batchSize=1000, maxQueryLength=64, seedBudgetMs=5000'],
    mockitoTools: 'verifyNoInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceServiceMockitoTest.java',
    snippet: `assertThat(properties.datasetSize()).isEqualTo(60_000);
assertThat(properties.batchSize()).isEqualTo(1_000);
verifyNoInteractions(attendanceRepository);`,
  },
  {
    id: 'e1',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Edge Cases',
    methodName: 'findByStudentId_nullBlankOrControlOnly_throwsInvalidInput',
    title: 'Rejects null, empty, whitespace, and control-char-only student IDs',
    assertions: ['Parameterized across 6 invalid inputs (null, "", "   ", tabs/newlines, Cc, Cf)', 'verifyNoInteractions(attendanceRepository)'],
    mockitoTools: '@ParameterizedTest · @NullAndEmptySource · verifyNoInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `@NullAndEmptySource
@ValueSource(strings = {"   ", "\\t\\r\\n", "\\u0000\\u0007\\u001F\\u007F", "\\u200B\\u202E"})
void findByStudentId_nullBlankOrControlOnly_throwsInvalidInput(String invalidId) {
    assertThatThrownBy(() -> service.findByStudentId(invalidId))
            .isInstanceOf(InvalidAttendanceInputException.class);
    verifyNoInteractions(attendanceRepository);
}`,
  },
  {
    id: 'e2',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Edge Cases',
    methodName: 'findById_nonPositiveId_throwsInvalidInput',
    title: 'Rejects null and non-positive record IDs (0, -1, -999)',
    assertions: ['Throws InvalidAttendanceInputException before touching repository'],
    mockitoTools: '@ParameterizedTest · verifyNoInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `assertThatThrownBy(() -> service.findById(invalidId))
        .isInstanceOf(InvalidAttendanceInputException.class);
verifyNoInteractions(attendanceRepository);`,
  },
  {
    id: 'e3',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Edge Cases',
    methodName: 'findById_missingRecord_throwsNotFound',
    title: 'Missing record raises AttendanceNotFoundException',
    assertions: ['Stubbed Optional.empty() throws domain 404 exception', 'verifyNoMoreInteractions(attendanceRepository)'],
    mockitoTools: '@Mock · verifyNoMoreInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `when(attendanceRepository.findById(404L)).thenReturn(Optional.empty());
assertThatThrownBy(() -> service.findById(404L))
        .isInstanceOf(AttendanceNotFoundException.class);`,
  },
  {
    id: 'e4',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Edge Cases',
    methodName: 'recordAttendance_oversizedStrings_areClampedSafely',
    title: 'Clamps 500-char ID, 400-char course, and 5,000-char notes safely',
    assertions: ['studentId == 64, courseCode == 64, notes == 256'],
    mockitoTools: 'ArgumentCaptor<AttendanceRecord>',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `assertThat(captor.getValue().getStudentId()).hasSize(64);
assertThat(captor.getValue().getCourseCode()).hasSize(64);
assertThat(captor.getValue().getNotes()).hasSize(256);`,
  },
  {
    id: 'e5',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Edge Cases',
    methodName: 'saveBatch_emptyList_returnsZeroedResult',
    title: 'Empty and null batches short-circuit with zero repository calls',
    assertions: ['Returns BatchIngestResult.empty()', 'verifyNoInteractions(attendanceRepository)'],
    mockitoTools: 'verifyNoInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `BatchIngestResult result = service.saveBatch(List.of());
assertThat(result.batchCount()).isZero();
verifyNoInteractions(attendanceRepository);`,
  },
  {
    id: 'e6',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Edge Cases',
    methodName: 'saveBatch_containsNullElement_throwsBeforePersistence',
    title: 'Batch containing null element fails fast before batch 1',
    assertions: ['Throws InvalidAttendanceInputException referencing index 1', 'Zero partial writes'],
    mockitoTools: 'verifyNoInteractions',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `assertThatThrownBy(() -> service.saveBatch(records))
        .isInstanceOf(InvalidAttendanceInputException.class)
        .hasMessageContaining("index 1");
verifyNoInteractions(attendanceRepository);`,
  },
  {
    id: 'x1',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Error Handler',
    methodName: 'exceptionHandler_invalidInput_returnsSafe400',
    title: '400 Bad Request omits SQL injection strings and CRLF payloads',
    assertions: ['detail does not contain "DROP TABLE"', 'Includes correlationId and timestamp'],
    mockitoTools: 'Direct GlobalExceptionHandler unit assertion',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
assertThat(response.getBody().getDetail()).doesNotContain("DROP TABLE");
assertThat(response.getBody().getProperties()).containsKeys("correlationId", "timestamp");`,
  },
  {
    id: 'x2',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Error Handler',
    methodName: 'exceptionHandler_notFound_returnsSafe404',
    title: '404 Not Found conceals internal primary keys',
    assertions: ['Returns static generic message without "98123"'],
    mockitoTools: 'Direct GlobalExceptionHandler unit assertion',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `assertThat(response.getBody().getDetail())
        .isEqualTo("The requested attendance record was not found.")
        .doesNotContain("98123");`,
  },
  {
    id: 'x3',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Error Handler',
    methodName: 'exceptionHandler_dataAccess_hidesSqlDetails',
    title: '503 Service Unavailable strips JDBC, SQL, and secret tokens',
    assertions: ['detail excludes "JDBC", "SELECT", "secret"'],
    mockitoTools: 'Direct GlobalExceptionHandler unit assertion',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `assertThat(response.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
assertThat(response.getBody().getDetail())
        .doesNotContain("JDBC").doesNotContain("SELECT").doesNotContain("secret");`,
  },
  {
    id: 'x4',
    suiteClass: 'AttendanceEdgeCaseTest',
    category: 'Error Handler',
    methodName: 'exceptionHandler_unexpected_hidesStackAndSecrets',
    title: '500 Internal Server Error hides exception classes and credentials',
    assertions: ['detail excludes "postgresql", "supersecret", "IllegalStateException"'],
    mockitoTools: 'Direct GlobalExceptionHandler unit assertion',
    filePath: 'src/test/java/com/portal/attendance/AttendanceEdgeCaseTest.java',
    snippet: `assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
assertThat(response.getBody().getDetail())
        .doesNotContain("postgresql").doesNotContain("supersecret");`,
  },
];

export const CONFIG_ITEMS = [
  { key: 'attendance.dataset-size', value: '60,000', bounds: '1 .. 500,000', note: 'Total synthetic seed volume' },
  { key: 'attendance.batch-size', value: '1,000', bounds: '1 .. 10,000', note: '60 chunks per full ingest' },
  { key: 'attendance.max-query-length', value: '64 chars', bounds: '1 .. 512', note: 'Identifier & query clamp' },
  { key: 'attendance.max-notes-length', value: '256 chars', bounds: '1 .. 2,048', note: 'Optional note clamp' },
  { key: 'attendance.seed-budget-ms', value: '5,000 ms', bounds: '1 .. 120,000', note: 'Full 60k seed ceiling' },
  { key: 'attendance.query-budget-ms', value: '250 ms', bounds: '1 .. 30,000', note: 'Lookup latency ceiling' },
  { key: 'attendance.batch-flush-budget-ms', value: '200 ms', bounds: '1 .. 30,000', note: 'Per-batch warning limit' },
];

export const SECURITY_CHECKS = [
  {
    control: 'Parameterized Queries',
    status: 'Verified',
    location: 'AttendanceRepository.java',
    detail: 'All lookups use Spring Data derived methods or JPQL @Param bindings. Zero string concatenation in SQL/JPQL.',
  },
  {
    control: 'No Secrets in Config',
    status: 'Verified',
    location: 'application.yml',
    detail: 'H2 in-memory dev defaults with ${DB_URL}, ${DB_USERNAME}, and ${DB_PASSWORD} env overrides. H2 console disabled.',
  },
  {
    control: 'Non-Leaking Error Responses',
    status: 'Verified',
    location: 'GlobalExceptionHandler.java',
    detail: 'RFC 7807 ProblemDetail payloads return opaque correlationId and timestamp; stack traces, SQL, and raw input suppressed.',
  },
  {
    control: 'Log-Forging Neutralization',
    status: 'Verified',
    location: 'GlobalExceptionHandler.java',
    detail: 'sanitizeForLog replaces \\r, \\n, and \\t before passing exception text to SLF4J loggers.',
  },
  {
    control: 'Control & BiDi Stripping',
    status: 'Verified',
    location: 'AttendanceService.java',
    detail: 'Strips ASCII control (\\p{Cc}) and Unicode format/BiDi (\\p{Cf}) chars before trimming and length clamping.',
  },
  {
    control: 'Least-Privilege CI Workflow',
    status: 'Verified',
    location: '.github/workflows/ci.yml',
    detail: 'Explicit permissions: contents: read, Temurin JDK 21 Maven cache, concurrency cancellation, and 15m timeout.',
  },
];

export const TRADEOFFS = [
  {
    decision: 'Mockito unit suite',
    alternative: '@DataJpaTest + Testcontainers PostgreSQL',
    rationale: 'Sub-second CI feedback, strict mock interaction assertions, zero Docker dependency.',
    mitigation: 'Add a nightly Testcontainers profile for SQL execution plans and index verification.',
  },
  {
    decision: 'Silent identifier/note clamping',
    alternative: 'Hard HTTP 400 on oversized input',
    rationale: 'Protects query memory and handles noisy kiosk scanner payloads predictably.',
    mitigation: 'DTO @Size constraints still reject extreme payloads (>512 / >2048 chars) at the API boundary.',
  },
  {
    decision: 'Pooled SEQUENCE generator',
    alternative: 'GenerationType.IDENTITY',
    rationale: 'Hibernate silently disables JDBC insert batching for IDENTITY columns; SEQUENCE (alloc=1000) keeps batching active.',
    mitigation: 'Sequence gaps may occur after rollbacks, which is harmless for surrogate primary keys.',
  },
  {
    decision: 'H2 PostgreSQL compatibility mode',
    alternative: 'Required local PostgreSQL instance',
    rationale: 'Zero-setup onboarding with zero credentials in version control.',
    mitigation: 'Run Flyway/Liquibase migrations and ddl-auto: validate against real PostgreSQL in staging.',
  },
  {
    decision: 'Deterministic synthetic dataset',
    alternative: 'Randomized property-based fuzzing',
    rationale: 'Reproducible batch counts and stable latency comparisons across CI runs.',
    mitigation: 'Supplement with parameterized Unicode edge cases in AttendanceEdgeCaseTest.',
  },
];
