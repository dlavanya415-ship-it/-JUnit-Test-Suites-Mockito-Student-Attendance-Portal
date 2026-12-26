import { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import {
  runBatchBenchmark,
  runInputHygiene,
  type BatchBenchmarkResult,
} from '../utils/hygieneEngine';

type ErrorScenarioKey = '400' | '404' | '503' | '500';

const DIRTY_PRESETS = [
  {
    label: 'Control + BiDi',
    value: '  \u0000STU-0042\r\n\t\u007F\u202E  ',
    maxLen: 64,
    required: true,
  },
  {
    label: 'Oversized ID (220 chars)',
    value: '  ' + 'A'.repeat(220) + '\r\n',
    maxLen: 64,
    required: true,
  },
  {
    label: 'Control-only (rejected)',
    value: '\u0000\u0007\r\n\t\u007F\u200B\u202E',
    maxLen: 64,
    required: true,
  },
  {
    label: 'Noisy Notes (320 chars)',
    value: 'Arrived\u0000  late\t due to   transit delay. ' + 'Details '.repeat(38),
    maxLen: 256,
    required: false,
  },
];

const ERROR_SCENARIOS: Record<
  ErrorScenarioKey,
  {
    label: string;
    httpStatus: number;
    exception: string;
    serverLog: string;
    responseBody: Record<string, unknown>;
  }
> = {
  '400': {
    label: '400 Invalid Input',
    httpStatus: 400,
    exception: 'InvalidAttendanceInputException("studentId=DROP TABLE students;\\r\\nFORGED")',
    serverLog: 'WARN  GlobalExceptionHandler - Rejected invalid attendance input correlationId=7c8b... reason=studentId=DROP TABLE students;__FORGED',
    responseBody: {
      type: 'https://portal.example/errors/invalid-input',
      title: 'Invalid Request',
      status: 400,
      detail: 'The attendance request contains invalid or blank input.',
      correlationId: '7c8b1e90-4a12-4d30-9f5c-32b0a91f8e21',
      timestamp: '2026-12-26T16:10:00Z',
    },
  },
  '404': {
    label: '404 Not Found',
    httpStatus: 404,
    exception: 'AttendanceNotFoundException("internal_record_pk=98123")',
    serverLog: 'INFO  GlobalExceptionHandler - Attendance record not found correlationId=41f3...',
    responseBody: {
      type: 'https://portal.example/errors/not-found',
      title: 'Resource Not Found',
      status: 404,
      detail: 'The requested attendance record was not found.',
      correlationId: '41f3d2a8-1934-46e2-b85c-6c0e9a1f73b4',
      timestamp: '2026-12-26T16:10:00Z',
    },
  },
  '503': {
    label: '503 Data Access',
    httpStatus: 503,
    exception: 'QueryTimeoutException("JDBC timeout on SELECT * FROM attendance_records WHERE secret=\'abc\'")',
    serverLog: 'ERROR GlobalExceptionHandler - Database access failure correlationId=9d2a... (stack trace retained server-side)',
    responseBody: {
      type: 'https://portal.example/errors/storage-unavailable',
      title: 'Service Temporarily Unavailable',
      status: 503,
      detail: 'Attendance storage is temporarily unavailable. Reference the correlation ID if this persists.',
      correlationId: '9d2a7e15-8b44-4c09-a1d6-7f32e54c8902',
      timestamp: '2026-12-26T16:10:00Z',
    },
  },
  '500': {
    label: '500 Unexpected',
    httpStatus: 500,
    exception: 'IllegalStateException("jdbc:postgresql://prod-db/app password=supersecret")',
    serverLog: 'ERROR GlobalExceptionHandler - Unhandled exception correlationId=e5c9... (stack trace retained server-side)',
    responseBody: {
      type: 'https://portal.example/errors/internal-error',
      title: 'Internal Server Error',
      status: 500,
      detail: 'An unexpected error occurred. Reference the correlation ID when contacting support.',
      correlationId: 'e5c94b12-0c71-41e8-93ab-58fd2190c41e',
      timestamp: '2026-12-26T16:10:00Z',
    },
  },
};

function visualizeControlChars(text: string): string {
  return text.replace(/[\p{Cc}\p{Cf}]/gu, (ch) => {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === '\r') return '\\r';
    if (ch === '\n') return '\\n';
    if (ch === '\t') return '\\t';
    return `\\u${code.toString(16).toUpperCase().padStart(4, '0')}`;
  });
}

export function SimulatorView() {
  const [rawInput, setRawInput] = useState(DIRTY_PRESETS[0].value);
  const [maxLength, setMaxLength] = useState(64);
  const [required, setRequired] = useState(true);

  const [datasetSize, setDatasetSize] = useState(60000);
  const [batchSize, setBatchSize] = useState(1000);
  const [benchmark, setBenchmark] = useState<BatchBenchmarkResult>(() =>
    runBatchBenchmark(60000, 1000, 5000, 200)
  );
  const [running, setRunning] = useState(false);

  const [errorScenario, setErrorScenario] = useState<ErrorScenarioKey>('500');

  const hygiene = useMemo(
    () => runInputHygiene(rawInput, maxLength, required),
    [rawInput, maxLength, required]
  );

  const handleRunBenchmark = () => {
    setRunning(true);
    window.setTimeout(() => {
      const safeBatch = Math.min(Math.max(100, batchSize), datasetSize);
      setBenchmark(runBatchBenchmark(datasetSize, safeBatch, 5000, 200));
      setRunning(false);
    }, 16);
  };

  const maxBarValue = Math.max(...benchmark.batchDurationsMs, 1);
  const activeError = ERROR_SCENARIOS[errorScenario];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Hygiene & Batch Timing Simulator
        </h1>
        <p className="text-sm text-slate-600">
          Executes the exact Java hygiene regexes, batching loop, and RFC 7807 error contract directly in your browser using monotonic{' '}
          <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">performance.now()</code> timing.
        </p>
      </div>

      {/* 1. Live Input Hygiene Sandbox */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Input Hygiene Pipeline</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mirrors AttendanceService.sanitizeCore(): strip [\p&#123;Cc&#125;\p&#123;Cf&#125;], collapse whitespace, trim, and clamp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {DIRTY_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setRawInput(preset.value);
                  setMaxLength(preset.maxLen);
                  setRequired(preset.required);
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label htmlFor="raw-hygiene-input" className="block text-xs font-medium text-slate-700 mb-1.5">
                Raw inbound string (escaped control preview below)
              </label>
              <textarea
                id="raw-hygiene-input"
                rows={3}
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                className="w-full p-3 font-mono text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
              <p className="mt-1.5 font-mono text-xs text-slate-500 break-all">
                Visible escape view: {visualizeControlChars(rawInput) || '(empty string)'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <span>Max length</span>
                <select
                  value={maxLength}
                  onChange={(e) => setMaxLength(Number(e.target.value))}
                  className="px-2.5 py-1.5 font-mono text-xs bg-white border border-slate-200 rounded-md text-slate-900"
                >
                  <option value={64}>64 (query/ID)</option>
                  <option value={256}>256 (notes)</option>
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={required}
                  onChange={(e) => setRequired(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                Reject if blank after sanitization
              </label>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">Sanitized output</span>
              <span
                className={`text-xs font-semibold ${
                  hygiene.rejectedAsBlank ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {hygiene.rejectedAsBlank
                  ? 'Rejected — 400 InvalidAttendanceInputException'
                  : 'Accepted — Safe for parameterized query'}
              </span>
            </div>

            <div className="p-3.5 bg-slate-900 text-slate-100 rounded-md font-mono text-xs min-h-[74px] break-all">
              {hygiene.rejectedAsBlank ? (
                <span className="text-red-300">
                  Throws InvalidAttendanceInputException: field must not be blank after sanitization
                </span>
              ) : hygiene.output.length === 0 ? (
                <span className="text-slate-400">(empty optional string)</span>
              ) : (
                hygiene.output
              )}
            </div>

            <div className="grid grid-cols-4 border border-slate-200 rounded-md divide-x divide-slate-200 text-center">
              <div className="py-2.5 px-2">
                <p className="text-[11px] text-slate-500">Raw len</p>
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{hygiene.rawLength}</p>
              </div>
              <div className="py-2.5 px-2">
                <p className="text-[11px] text-slate-500">Ctrl stripped</p>
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{hygiene.strippedControlCount}</p>
              </div>
              <div className="py-2.5 px-2">
                <p className="text-[11px] text-slate-500">Clamped</p>
                <p className="font-mono text-sm font-semibold text-slate-900">{hygiene.wasClamped ? 'Yes' : 'No'}</p>
              </div>
              <div className="py-2.5 px-2">
                <p className="text-[11px] text-slate-500">Final len</p>
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">{hygiene.outputLength}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Live 60,000-Record Batch Benchmark */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">60,000-Record Batched Timing Benchmark</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Measures real in-browser execution of hygiene sanitization + chunk partitioning across every batch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>Dataset</span>
              <select
                value={datasetSize}
                onChange={(e) => setDatasetSize(Number(e.target.value))}
                className="px-2.5 py-1.5 font-mono text-xs bg-white border border-slate-200 rounded-md text-slate-900"
              >
                <option value={10000}>10,000</option>
                <option value={30000}>30,000</option>
                <option value={60000}>60,000</option>
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <span>Batch</span>
              <select
                value={batchSize}
                onChange={(e) => setBatchSize(Number(e.target.value))}
                className="px-2.5 py-1.5 font-mono text-xs bg-white border border-slate-200 rounded-md text-slate-900"
              >
                <option value={500}>500</option>
                <option value={1000}>1,000</option>
                <option value={2500}>2,500</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleRunBenchmark}
              disabled={running}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Running...' : 'Run Benchmark'}
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <p className="text-xs text-slate-500">Total Elapsed</p>
              <p className="text-xl font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
                {benchmark.totalMs.toFixed(2)} ms
              </p>
              <p className="text-xs text-emerald-700 font-medium">
                {benchmark.withinSeedBudget ? 'Pass (<= 5,000 ms)' : 'Exceeded budget'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Batches Flushed</p>
              <p className="text-xl font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
                {benchmark.batchCount}
              </p>
              <p className="text-xs text-slate-500 tabular-nums">
                {benchmark.batchSize.toLocaleString()} records/batch
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Avg Batch</p>
              <p className="text-xl font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
                {benchmark.avgBatchMs.toFixed(3)} ms
              </p>
              <p className="text-xs text-slate-500">budget 200 ms</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Min Batch</p>
              <p className="text-xl font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
                {benchmark.minBatchMs.toFixed(3)} ms
              </p>
              <p className="text-xs text-slate-500">warmed loop</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Max Batch</p>
              <p className="text-xl font-semibold font-mono text-slate-900 tabular-nums mt-0.5">
                {benchmark.maxBatchMs.toFixed(3)} ms
              </p>
              <p className="text-xs text-emerald-700 font-medium">
                {benchmark.withinBatchBudget ? 'Pass (<= 200 ms)' : 'Exceeded'}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Per-batch hygiene & chunking latency (ms)</span>
              <span className="font-mono tabular-nums">
                Batch 1 .. Batch {benchmark.batchCount}
              </span>
            </div>
            <div className="w-full h-36 bg-slate-50 border border-slate-200 rounded-md p-3 flex items-end">
              <svg
                viewBox={`0 0 ${Math.max(benchmark.batchCount * 12, 120)} 100`}
                className="w-full h-full overflow-visible"
                role="img"
                aria-label="Bar chart of latency across each batch"
              >
                {benchmark.batchDurationsMs.map((dur, idx) => {
                  const barHeight = Math.max(4, (dur / maxBarValue) * 92);
                  const x = idx * 12 + 1;
                  return (
                    <g key={idx}>
                      <rect
                        x={x}
                        y={100 - barHeight}
                        width={9}
                        height={barHeight}
                        rx={1.5}
                        className="fill-blue-700/85 hover:fill-blue-900 transition-colors"
                      >
                        <title>{`Batch ${idx + 1}: ${dur.toFixed(3)} ms`}</title>
                      </rect>
                    </g>
                  );
                })}
              </svg>
            </div>
            <p className="text-xs text-slate-500">
              Note: Browser measurements reflect client-side V8 sanitization and array batching overhead without JDBC network round-trips. Run <code className="font-mono text-slate-700">./run.sh</code> locally to record JVM Surefire timings.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Non-Leaking ProblemDetail Preview */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Non-Leaking Error Responses</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Compares internal server exceptions against the sanitized RFC 7807 ProblemDetail emitted by GlobalExceptionHandler.java.
            </p>
          </div>
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-md" role="tablist" aria-label="Select error scenario">
            {(['400', '404', '503', '500'] as ErrorScenarioKey[]).map((key) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={errorScenario === key}
                onClick={() => setErrorScenario(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  errorScenario === key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ERROR_SCENARIOS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-500">Server-side exception (never sent to client)</p>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md font-mono text-xs text-slate-800 break-all">
              {activeError.exception}
            </div>
            <p className="text-xs font-medium text-slate-500 pt-1">SLF4J server log (CR/LF stripped)</p>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-md font-mono text-xs text-slate-600 break-all">
              {activeError.serverLog}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-medium text-slate-500">
              HTTP {activeError.httpStatus} ProblemDetail returned to client
            </p>
            <pre className="p-3.5 bg-slate-950 text-emerald-300 rounded-md font-mono text-xs leading-relaxed overflow-x-auto">
              <code>{JSON.stringify(activeError.responseBody, null, 2)}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
