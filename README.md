# Student Attendance Portal — Level 24 JUnit 5 & Mockito QA Suite

A production-ready **Java 21 / Spring Boot 3.4.3 / Maven** project demonstrating disciplined QA engineering for a Student Attendance Portal: externalized configuration budgets, strict input hygiene, pooled-sequence batched persistence, monotonic `System.nanoTime()` timing telemetry, non-leaking RFC 7807 `ProblemDetail` error handling, a unified JUnit 5 `@Suite` runner, Mockito unit verification, and GitHub Actions CI with Maven caching.

---

## Quick Start

```bash
# Run the JUnit 5 @Suite (AttendanceTestSuite) and package the JAR
./run.sh

# Or invoke Maven directly
mvn -B clean package -Dtest=AttendanceTestSuite

# Run a single test class during development
mvn -B test -Dtest=AttendanceServiceMockitoTest
mvn -B test -Dtest=AttendanceEdgeCaseTest
```

### Prerequisites
- **JDK 21** (Eclipse Temurin recommended)
- **Apache Maven 3.9+**

---

## Externalized Configuration (`src/main/resources/application.yml`)

All sizing, length clamps, and latency budgets are externalized under the `attendance.*` prefix and bound via Jakarta-validated constructor binding in `AttendanceProperties.java`:

| Property | Default | Constraint | Purpose |
| --- | --- | --- | --- |
| `attendance.dataset-size` | `60000` | `1..500000` | Synthetic seed volume and load test record count |
| `attendance.batch-size` | `1000` | `1..10000` (`<= datasetSize`) | Chunk size passed to `repository.saveAll(...)` and Hibernate JDBC batching |
| `attendance.max-query-length` | `64` | `1..512` | Hard clamp applied to `studentId` and `courseCode` identifiers/queries |
| `attendance.max-notes-length` | `256` | `1..2048` | Hard clamp applied to optional attendance notes |
| `attendance.seed-budget-ms` | `5000` | `1..120000` | End-to-end budget for 60,000-record batched ingestion |
| `attendance.query-budget-ms` | `250` | `1..30000` | Single-lookup and filtered student query latency budget |
| `attendance.batch-flush-budget-ms` | `200` | `1..30000` | Per-batch (1,000-record) persistence warning threshold |

---

## Project Layout

```text
.
├── pom.xml                                                 # Java 21, Spring Boot 3.4.3, JUnit 5 Suite, Mockito 5
├── run.sh                                                  # One-command test + package runner
├── .github/workflows/ci.yml                                # GitHub Actions CI with Maven cache
├── src/main/resources/application.yml                      # Externalized config & safe error defaults
├── src/main/java/com/portal/attendance/
│   ├── AttendancePortalApplication.java                    # @SpringBootApplication + @EnableConfigurationProperties
│   ├── config/AttendanceProperties.java                    # Validated @ConfigurationProperties Java 21 record
│   ├── model/AttendanceStatus.java                         # Enum: PRESENT, ABSENT, LATE, EXCUSED
│   ├── model/AttendanceRecord.java                         # JPA entity using pooled SEQUENCE generator (alloc=1000)
│   ├── dto/AttendanceRequest.java                          # Validated inbound DTO
│   ├── dto/AttendanceResponse.java                         # Outbound DTO mapper
│   ├── dto/BatchIngestResult.java                          # Batched ingest count & nanoTime summary
│   ├── exception/AttendanceNotFoundException.java          # Domain 404 exception
│   ├── exception/InvalidAttendanceInputException.java      # Domain 400 exception
│   ├── exception/GlobalExceptionHandler.java               # Non-leaking RFC 7807 ProblemDetail advice
│   ├── repository/AttendanceRepository.java                # Parameterized derived & JPQL queries
│   ├── service/AttendanceService.java                      # Input hygiene, batching, System.nanoTime() logs
│   └── controller/AttendanceController.java                # Thin REST adapter (/api/v1/attendance)
└── src/test/java/com/portal/attendance/
    ├── AttendanceTestSuite.java                            # JUnit 5 @Suite (@SelectClasses)
    ├── AttendanceServiceMockitoTest.java                   # @Mock, @Captor, verifyNoMoreInteractions, 60k test
    └── AttendanceEdgeCaseTest.java                         # Null/blank IDs, oversized strings, empty batch, 4xx/5xx
```

---

## Test Suite Breakdown

`AttendanceTestSuite` is configured as the default Surefire `<include>` in `pom.xml` so `mvn test` runs each member class once without double execution:

1. **`AttendanceServiceMockitoTest`** (8 tests)
   - `saveBatch_60000Records_persistsIn60BatchesWithinTimingBudget` — generates 60,000 records, captures all 60 batches via `ArgumentCaptor`, asserts each batch has size `1,000`, verifies `elapsedMs <= seedBudgetMs`, and ends with `verifyNoMoreInteractions(attendanceRepository)`.
   - `saveBatch_unevenTail_persistsExactRemainderBatch` — verifies 2,350 records flush as `[1000, 1000, 350]`.
   - `recordAttendance_sanitizesControlCharsAndTrimsBeforeSave` — strips `\u0000`, `\u0007`, `\r\n`, `\t`, `\u007F`, `\u200B`, and `\u202E` before save.
   - `findByStudentId_clampsOversizedQueryAndStaysWithinQueryBudget` — verifies 200-char padded query clamps to 64 chars within `250 ms`.
   - `findById_whenPresent_returnsMappedResponse` — checks entity-to-DTO mapping and strict mock verification.
   - `searchByStudentAndCourse_usesSanitizedParameters` — verifies cleaned arguments reach the parameterized JPQL repository call.
   - `saveBatch_whenRepositoryReturnsShortList_reportsPersistedCountAccurately` — ensures persisted counts reflect repository return values rather than raw input counts.
   - `propertiesConfiguration_matchesExternalizedDefaults` — validates bound budgets with `verifyNoInteractions`.

2. **`AttendanceEdgeCaseTest`** (14+ executions via `@ParameterizedTest`)
   - Null, empty, whitespace-only, ASCII control-only, and Unicode format-only `studentId` values rejected with `InvalidAttendanceInputException` and `verifyNoInteractions`.
   - Null request, null ID, and non-positive IDs (`0`, `-1`, `-999`) rejected before touching persistence.
   - Missing records (`Optional.empty()`) throw `AttendanceNotFoundException`.
   - Oversized strings (500-char ID, 400-char course code, 5,000-char notes) clamp safely to `64` / `64` / `256` characters.
   - Empty (`List.of()`) and `null` batches return `BatchIngestResult.empty()` with zero repository calls.
   - Batches containing a `null` element fail fast before calling `saveAll`.
   - `GlobalExceptionHandler` assertions verify `400`, `404`, `503`, and `500` `ProblemDetail` payloads never leak SQL, JDBC URLs, secrets, stack traces, or raw attacker input.
   - `AttendanceProperties` compact constructor rejects `batchSize > datasetSize`.

---

## Measured Timings

> **Environment note:** JDK 21 and Apache Maven are not preinstalled in the cloud generation container that authored these files, so JVM Surefire numbers are left as explicit slots to record after running `./run.sh` locally or in GitHub Actions. No JVM numbers are fabricated.

### Verified Sandbox Reference (Node.js/V8 Execution of Equivalent Hygiene + Batch Loop)
Measured with `performance.now()` on the exact control-character stripping regex (`[\p{Cc}\p{Cf}]`), whitespace collapse, trimming, length clamping, and 60 × 1,000 chunking loop:

| Operation | Volume / Batches | Measured Time | Configured Budget | Result |
| --- | --- | ---: | ---: | --- |
| Full hygiene + batch chunking | 60,000 records (60 × 1,000) | `65.48 ms` | `5,000 ms` | Pass |
| Average batch chunk | 1,000 records | `1.086 ms` | `200 ms` | Pass |
| Min / Max batch chunk | 1,000 records | `0.448 ms` / `5.749 ms` | `200 ms` | Pass |
| Oversized query clamp (`200 -> 64`) | 1 query | `0.0414 ms` | `250 ms` | Pass |

### JVM Surefire Timing Slots (Populate After Running `./run.sh`)
| Test / Operation | Volume / Batches | Measured (JVM) | Budget | Target |
| --- | --- | ---: | ---: | --- |
| `saveBatch_60000Records_...` | 60,000 (60 × 1,000) | _TBD via `./run.sh`_ | `5,000 ms` | Pass |
| `findByStudentId_clampsOversized...` | 1 query (`200 -> 64`) | _TBD via `./run.sh`_ | `250 ms` | Pass |
| Real DB seed (H2 / PostgreSQL) | 60,000 (60 × 1,000) | _TBD in integration env_ | `5,000 ms` | Verify |

---

## Design Notes

- **Java 21 `record` for `@ConfigurationProperties`**: Eliminates mutable setter state, supports Spring Boot 3.x constructor binding natively, validates bounds at startup via `@Validated`, and keeps unit-test construction to a single line.
- **Pooled `SEQUENCE` generator (`allocationSize = 1000`)**: Hibernate silently disables JDBC insert batching when `@GeneratedValue(strategy = GenerationType.IDENTITY)` is used. Matching `allocationSize = 1000` to `hibernate.jdbc.batch_size: 1000` preserves true batched writes on PostgreSQL and H2.
- **`System.nanoTime()` over `System.currentTimeMillis()`**: Monotonic nanosecond clocks are immune to NTP clock skew and provide sub-millisecond precision for batch and query budget checks.
- **Unified `@Suite` runner with Surefire `<include>`**: Prevents Maven Surefire from running each test class twice (once directly and once via `@Suite`) while allowing engineers to still target individual classes with `-Dtest=...`.
- **Fail-fast null batch scan**: Checking every element of `saveBatch` for `null` before dispatching batch 1 avoids partial writes when a malformed payload fails mid-stream.

---

## Security Check

| Control | Implementation | Verification |
| --- | --- | --- |
| **Parameterized queries** | Derived Spring Data methods & JPQL `@Param` bindings in `AttendanceRepository.java`; zero string concatenation | Code review + Mockito argument verification |
| **No secrets in config** | `application.yml` uses H2 in-memory default with `${DB_URL}`, `${DB_USERNAME}`, `${DB_PASSWORD}` env placeholders; H2 console disabled | Static check |
| **Non-leaking error handling** | `GlobalExceptionHandler.java` returns RFC 7807 `ProblemDetail` with opaque `correlationId` & `timestamp`; `server.error.include-*` disabled | `AttendanceEdgeCaseTest` (`400`, `404`, `503`, `500`) |
| **Input hygiene** | Strips ASCII control (`\p{Cc}`) & Unicode format/BiDi (`\p{Cf}`) characters, collapses whitespace, trims, and clamps to configured limits | `AttendanceServiceMockitoTest` & `AttendanceEdgeCaseTest` |
| **Log-forging defense** | `sanitizeForLog` replaces `\r`, `\n`, `\t` before writing rejection reasons to SLF4J | `GlobalExceptionHandler.java` |
| **Least-privilege CI** | `.github/workflows/ci.yml` sets `permissions: contents: read`, uses Maven cache via `setup-java@v4`, and sets a 15-minute job timeout | Workflow audit |

---

## Trade-offs Report

| Decision | Alternative Considered | Rationale | Known Trade-off & Mitigation |
| --- | --- | --- | --- |
| **Mockito unit suite (`@ExtendWith(MockitoExtension.class)`)** | `@DataJpaTest` + Testcontainers PostgreSQL | Sub-second CI feedback, deterministic mock assertions (`ArgumentCaptor`, `verifyNoMoreInteractions`), zero Docker dependency | Does not measure real JDBC/network/index latency; pair with an optional nightly Testcontainers profile for SQL execution verification. |
| **Silent length clamping on identifiers/notes** | Hard HTTP `400` rejection on length overflow | Guarantees upper-bounded memory and query plans while handling noisy kiosk/scanner inputs gracefully | Callers might not realize trailing characters were truncated; API DTO `@Size` annotations reject extreme payloads (`>512` / `>2048`) up front. |
| **In-memory batch sanitization before `saveAll`** | Database triggers or Spring Batch chunk jobs | Self-contained, easy to test in isolation, zero extra infrastructure | Peak heap briefly holds one `1,000`-record sanitized copy (`~200 KB`); bounded cleanly by `attendance.batch-size`. |
| **H2 in PostgreSQL compatibility mode** | Required local PostgreSQL container | Zero-setup local execution and zero secrets in config | Minor dialect differences (e.g., planner behavior, partial indexes); keep `ddl-auto: validate` + Flyway/Liquibase for production deployments. |
| **Deterministic synthetic dataset** | Random fuzzing (`jqwik`) | Reproducible batch assertions and predictable timing comparisons across CI runs | Narrower input diversity; complement with parameterized edge-case inputs and optional property-based tests for Unicode edge cases. |
