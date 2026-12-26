import { SECURITY_CHECKS, TRADEOFFS } from '../data/projectCatalog';

interface SecurityTradeoffsViewProps {
  onOpenFile: (path: string) => void;
}

const FILE_PATH_MAP: Record<string, string> = {
  'AttendanceRepository.java': 'src/main/java/com/portal/attendance/repository/AttendanceRepository.java',
  'application.yml': 'src/main/resources/application.yml',
  'GlobalExceptionHandler.java': 'src/main/java/com/portal/attendance/exception/GlobalExceptionHandler.java',
  'AttendanceService.java': 'src/main/java/com/portal/attendance/service/AttendanceService.java',
  '.github/workflows/ci.yml': '.github/workflows/ci.yml',
};

export function SecurityTradeoffsView({ onOpenFile }: SecurityTradeoffsViewProps) {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Security Audit, Timings & Trade-offs
        </h1>
        <p className="text-sm text-slate-600">
          Summary of controls, verified sandbox timings, design rationale, and architectural trade-offs documented in README.md.
        </p>
      </div>

      {/* Security Check Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Security Check</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Static and unit-tested safeguards covering queries, secrets, error payloads, and CI permissions.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">Control</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 whitespace-nowrap">File</th>
                <th className="py-2.5 pl-3 pr-5">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SECURITY_CHECKS.map((item) => (
                <tr key={item.control} className="hover:bg-slate-50/60">
                  <td className="py-3 pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap">
                    {item.control}
                  </td>
                  <td className="py-3 px-3 text-xs font-semibold text-emerald-700 whitespace-nowrap">
                    {item.status}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => {
                        const target = FILE_PATH_MAP[item.location];
                        if (target) onOpenFile(target);
                      }}
                      className="font-mono text-xs text-blue-700 hover:underline"
                    >
                      {item.location}
                    </button>
                  </td>
                  <td className="py-3 pl-3 pr-5 text-xs text-slate-600 leading-relaxed">
                    {item.detail}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Measured Timings */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Measured Timings Report</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Transparent separation between measured Node.js/V8 sandbox timings and JVM Surefire slots pending local/CI execution.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Operation</th>
                <th className="py-2.5 px-3">Runtime</th>
                <th className="py-2.5 px-3 text-right">Measured</th>
                <th className="py-2.5 px-3 text-right">Budget</th>
                <th className="py-2.5 pl-3 pr-5 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="py-3 pl-5 pr-3 font-medium text-slate-900">
                  Full hygiene + chunking (60,000 records, 60 × 1,000)
                </td>
                <td className="py-3 px-3 text-slate-600">Node.js/V8 sandbox</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">65.48 ms</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">5,000 ms</td>
                <td className="py-3 pl-3 pr-5 text-right font-semibold text-emerald-700">Pass</td>
              </tr>
              <tr>
                <td className="py-3 pl-5 pr-3 font-medium text-slate-900">
                  Average batch chunk (1,000 records)
                </td>
                <td className="py-3 px-3 text-slate-600">Node.js/V8 sandbox</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">1.086 ms</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">200 ms</td>
                <td className="py-3 pl-3 pr-5 text-right font-semibold text-emerald-700">Pass</td>
              </tr>
              <tr>
                <td className="py-3 pl-5 pr-3 font-medium text-slate-900">
                  Min / Max batch chunk (1,000 records)
                </td>
                <td className="py-3 px-3 text-slate-600">Node.js/V8 sandbox</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">0.448 / 5.749 ms</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">200 ms</td>
                <td className="py-3 pl-3 pr-5 text-right font-semibold text-emerald-700">Pass</td>
              </tr>
              <tr>
                <td className="py-3 pl-5 pr-3 font-medium text-slate-900">
                  Oversized query clamp (200 chars → 64 chars)
                </td>
                <td className="py-3 px-3 text-slate-600">Node.js/V8 sandbox</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900">0.0414 ms</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">250 ms</td>
                <td className="py-3 pl-3 pr-5 text-right font-semibold text-emerald-700">Pass</td>
              </tr>
              <tr>
                <td className="py-3 pl-5 pr-3 font-medium text-slate-900">
                  saveBatch_60000Records_... (Surefire)
                </td>
                <td className="py-3 px-3 text-slate-600">JDK 21 / Maven</td>
                <td className="py-3 px-3 text-right font-mono text-slate-500">Run ./run.sh</td>
                <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-500">5,000 ms</td>
                <td className="py-3 pl-3 pr-5 text-right font-medium text-amber-700">Pending local JDK</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Trade-offs Report */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Engineering Trade-offs</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Documented decisions, rejected alternatives, and mitigations for production hardening.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenFile('README.md')}
            className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
          >
            Open README.md
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3">Decision</th>
                <th className="py-2.5 px-3">Alternative</th>
                <th className="py-2.5 px-3">Rationale</th>
                <th className="py-2.5 pl-3 pr-5">Trade-off / Mitigation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {TRADEOFFS.map((row) => (
                <tr key={row.decision} className="hover:bg-slate-50/60 align-top">
                  <td className="py-3.5 pl-5 pr-3 font-medium text-slate-900 whitespace-nowrap">
                    {row.decision}
                  </td>
                  <td className="py-3.5 px-3 text-slate-600">{row.alternative}</td>
                  <td className="py-3.5 px-3 text-slate-600 leading-relaxed">{row.rationale}</td>
                  <td className="py-3.5 pl-3 pr-5 text-slate-600 leading-relaxed">{row.mitigation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
