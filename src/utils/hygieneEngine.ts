// Mirrors AttendanceService.java regexes exactly:
// CONTROL_AND_FORMAT_CHARS = Pattern.compile("[\\p{Cc}\\p{Cf}]")
// COLLAPSE_WHITESPACE = Pattern.compile("\\s+")
const CONTROL_AND_FORMAT_CHARS = /[\p{Cc}\p{Cf}]/gu;
const COLLAPSE_WHITESPACE = /\s+/g;

export interface HygieneResult {
  rawLength: number;
  strippedControlCount: number;
  collapsedWhitespaceCount: number;
  wasClamped: boolean;
  output: string;
  outputLength: number;
  rejectedAsBlank: boolean;
  elapsedMs: number;
}

export function runInputHygiene(rawValue: string, maxLength: number, required: boolean): HygieneResult {
  const start = performance.now();
  const controlMatches = rawValue.match(CONTROL_AND_FORMAT_CHARS);
  const strippedControlCount = controlMatches ? controlMatches.length : 0;

  const stripped = rawValue.replace(CONTROL_AND_FORMAT_CHARS, '');
  const trimmedPre = stripped.trim();
  const normalized = stripped.replace(COLLAPSE_WHITESPACE, ' ').trim();
  const collapsedWhitespaceCount = Math.max(0, stripped.length - trimmedPre.length) +
    Math.max(0, trimmedPre.length - normalized.length);

  const wasClamped = normalized.length > maxLength;
  const output = wasClamped ? normalized.slice(0, maxLength).trim() : normalized;
  const elapsedMs = performance.now() - start;

  return {
    rawLength: rawValue.length,
    strippedControlCount,
    collapsedWhitespaceCount,
    wasClamped,
    output,
    outputLength: output.length,
    rejectedAsBlank: required && output.length === 0,
    elapsedMs,
  };
}

export interface BatchBenchmarkResult {
  datasetSize: number;
  batchSize: number;
  batchCount: number;
  totalMs: number;
  avgBatchMs: number;
  minBatchMs: number;
  maxBatchMs: number;
  batchDurationsMs: number[];
  withinSeedBudget: boolean;
  withinBatchBudget: boolean;
  seedBudgetMs: number;
  batchBudgetMs: number;
}

export function runBatchBenchmark(
  datasetSize: number,
  batchSize: number,
  seedBudgetMs = 5000,
  batchBudgetMs = 200
): BatchBenchmarkResult {
  const statuses = ['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'];
  const rawRecords = new Array<{ studentId: string; courseCode: string; status: string; notes: string }>(datasetSize);

  for (let i = 0; i < datasetSize; i++) {
    rawRecords[i] = {
      studentId: `STU-${String((i % 6000) + 1).padStart(6, '0')}`,
      courseCode: `CS-${101 + (i % 12)}`,
      status: statuses[i % statuses.length],
      notes: i % 5 === 0 ? 'Verified via kiosk check-in' : '',
    };
  }

  const sanitize = (value: string, max: number): string => {
    const clean = value.replace(CONTROL_AND_FORMAT_CHARS, '').replace(COLLAPSE_WHITESPACE, ' ').trim();
    return clean.length > max ? clean.slice(0, max).trim() : clean;
  };

  const batchDurationsMs: number[] = [];
  const totalStart = performance.now();

  for (let start = 0; start < datasetSize; start += batchSize) {
    const batchStart = performance.now();
    const end = Math.min(start + batchSize, datasetSize);
    const chunk = new Array(end - start);

    for (let i = start; i < end; i++) {
      const r = rawRecords[i];
      chunk[i - start] = {
        studentId: sanitize(r.studentId, 64),
        courseCode: sanitize(r.courseCode, 64),
        status: r.status,
        notes: sanitize(r.notes, 256),
      };
    }

    batchDurationsMs.push(performance.now() - batchStart);
  }

  const totalMs = performance.now() - totalStart;
  const maxBatchMs = Math.max(...batchDurationsMs);
  const minBatchMs = Math.min(...batchDurationsMs);
  const avgBatchMs = batchDurationsMs.reduce((sum, v) => sum + v, 0) / batchDurationsMs.length;

  return {
    datasetSize,
    batchSize,
    batchCount: batchDurationsMs.length,
    totalMs,
    avgBatchMs,
    minBatchMs,
    maxBatchMs,
    batchDurationsMs,
    withinSeedBudget: totalMs <= seedBudgetMs,
    withinBatchBudget: maxBatchMs <= batchBudgetMs,
    seedBudgetMs,
    batchBudgetMs,
  };
}
