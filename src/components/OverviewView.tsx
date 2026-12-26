import { useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, ExternalLink, Search } from 'lucide-react';
import { CONFIG_ITEMS, PROJECT_FILES, TEST_CASES, type TestCaseSpec } from '../data/projectCatalog';

interface OverviewViewProps {
  onOpenFile: (path: string) => void;
  onNavigateTab: (tab: 'overview' | 'sources' | 'simulator' | 'security') => void;
}

type FilterKey = 'All' | 'Mockito Unit' | 'Edge Cases' | 'Error Handler';

export function OverviewView({ onOpenFile, onNavigateTab }: OverviewViewProps) {
  const [filter, setFilter] = useState<FilterKey>('All');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string>('m1');
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const filteredTests = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TEST_CASES.filter((t) => {
      if (filter !== 'All' && t.category !== filter) return false;
      if (!q) return true;
      return (
        t.methodName.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.mockitoTools.toLowerCase().includes(q) ||
        t.suiteClass.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const copyCommand = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCmd(id);
      setTimeout(() => setCopiedCmd(null), 1800);
    } catch {
      // Clipboard may be restricted in some sandboxed contexts
    }
  };

  const quickCommands = [
    { id: 'run', label: 'Full suite & JAR package', cmd: './run.sh' },
    { id: 'suite', label: 'Run JUnit 5 @Suite directly', cmd: 'mvn -B test -Dtest=AttendanceTestSuite' },
    { id: 'mockito', label: 'Run Mockito unit tests only', cmd: 'mvn -B test -Dtest=AttendanceServiceMockitoTest' },
    { id: 'edge', label: 'Run edge-case tests only', cmd: 'mvn -B test -Dtest=AttendanceEdgeCaseTest' },
  ];

  return (
    <div className="space-y-8">
      {/* Header & Summary */}
      <section className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium text-slate-500">
            Java 21 · Spring Boot 3.4.3 · Maven · JUnit 5 @Suite · Mockito 5
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 text-balance">
            Student Attendance Portal Test Suite
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Complete, production-ready Level 24 QA engineering project featuring externalized timing budgets,
            control-character input hygiene, pooled-sequence batched persistence, non-leaking RFC 7807 error
            responses, and GitHub Actions CI with Maven caching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('simulator')}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Run Browser Benchmark
          </button>
          <button
            type="button"
            onClick={() => onOpenFile('src/test/java/com/portal/attendance/AttendanceTestSuite.java')}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            Inspect @Suite Runner
          </button>
        </div>
      </section>

      {/* Externalized Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs text-slate-500">Externalized Dataset</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">60,000</p>
          <p className="mt-1 text-xs text-slate-500">records · 60 batches × 1,000</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Seed Timing Budget</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">5,000 ms</p>
          <p className="mt-1 text-xs text-slate-500">200 ms per-batch ceiling</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Query Clamp & Budget</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">64 / 250</p>
          <p className="mt-1 text-xs text-slate-500">max chars / max ms</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Project Artifacts</p>
          <p className="mt-1.5 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {PROJECT_FILES.length} files
          </p>
          <p className="mt-1 text-xs text-slate-500">{TEST_CASES.length} test methods in @Suite</p>
        </div>
      </section>

      {/* Suite Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex flex-col gap-4 p-5 border-b border-slate-200 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">JUnit 5 @Suite Test Matrix</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              AttendanceTestSuite.java groups AttendanceServiceMockitoTest and AttendanceEdgeCaseTest. Click any row to inspect assertions.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter test methods..."
                aria-label="Filter test methods"
                className="w-full sm:w-52 pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="inline-flex items-center p-1 bg-slate-100 rounded-md" role="tablist" aria-label="Filter test category">
              {(['All', 'Mockito Unit', 'Edge Cases', 'Error Handler'] as FilterKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  onClick={() => setFilter(key)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    filter === key
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 pl-5 pr-3 w-8"></th>
                <th className="py-2.5 px-3">Test Case</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Class</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Category</th>
                <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredTests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No test methods match your current search.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setFilter('All');
                        setQuery('');
                      }}
                      className="text-blue-700 font-medium hover:underline"
                    >
                      Reset filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredTests.map((tc: TestCaseSpec) => {
                  const isOpen = expandedId === tc.id;
                  return (
                    <tr key={tc.id} className="group">
                      <td colSpan={5} className="p-0">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? '' : tc.id)}
                          aria-expanded={isOpen}
                          className="w-full grid grid-cols-[2rem_minmax(220px,1.5fr)_minmax(180px,0.9fr)_120px_minmax(170px,0.8fr)] items-center text-left py-3 px-0 hover:bg-slate-50/80 transition-colors"
                        >
                          <span className="pl-5 pr-1 text-slate-400">
                            {isOpen ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </span>
                          <span className="px-3 min-w-0">
                            <span className="block font-medium text-slate-900 truncate">{tc.title}</span>
                            <span className="block font-mono text-xs text-slate-500 truncate mt-0.5">
                              {tc.methodName}()
                            </span>
                          </span>
                          <span className="px-3 font-mono text-xs text-slate-600 truncate">
                            {tc.suiteClass}
                          </span>
                          <span className="px-3 text-xs text-slate-600 whitespace-nowrap">
                            {tc.category}
                          </span>
                          <span className="pl-3 pr-5 text-right text-xs text-slate-500 truncate">
                            {tc.mockitoTools.split(' · ')[0]}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="px-5 pb-5 pt-2 pl-12 bg-slate-50/60 border-t border-slate-100 grid gap-5 lg:grid-cols-2">
                            <div className="space-y-3">
                              <p className="text-xs font-medium text-slate-500">
                                {tc.mockitoTools}
                              </p>
                              <ul className="space-y-1.5 text-sm text-slate-700">
                                {tc.assertions.map((assertion, idx) => (
                                  <li key={idx} className="flex items-start gap-2">
                                    <span className="text-slate-400 font-mono text-xs mt-0.5 tabular-nums">
                                      0{idx + 1}.
                                    </span>
                                    <span>{assertion}</span>
                                  </li>
                                ))}
                              </ul>
                              <button
                                type="button"
                                onClick={() => onOpenFile(tc.filePath)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline mt-1"
                              >
                                Open full file in Source Explorer
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <pre className="p-3.5 bg-slate-900 text-slate-100 rounded-md text-xs font-mono leading-relaxed overflow-x-auto">
                              <code>{tc.snippet}</code>
                            </pre>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Split: Externalized Config + CI/Quickstart */}
      <div className="grid gap-6 lg:grid-cols-12 items-stretch">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Externalized Budgets</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                src/main/resources/application.yml bound via @ConfigurationProperties
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenFile('src/main/resources/application.yml')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              View YAML
            </button>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pl-5 pr-3">Property</th>
                  <th className="py-2.5 px-3 text-right">Value</th>
                  <th className="py-2.5 px-3">Bounds</th>
                  <th className="py-2.5 pl-3 pr-5">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CONFIG_ITEMS.map((item) => (
                  <tr key={item.key} className="hover:bg-slate-50/60">
                    <td className="py-2.5 pl-5 pr-3 font-mono text-xs text-slate-800 whitespace-nowrap">
                      {item.key}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs font-semibold text-slate-900 text-right tabular-nums whitespace-nowrap">
                      {item.value}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {item.bounds}
                    </td>
                    <td className="py-2.5 pl-3 pr-5 text-xs text-slate-600">{item.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">One-Command Run & CI</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  GitHub Actions runs ./run.sh on every push with Temurin JDK 21 and Maven caching.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenFile('.github/workflows/ci.yml')}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                View CI
              </button>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {quickCommands.map((item) => (
                <div key={item.id} className="py-3 first:pt-3 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">{item.label}</p>
                    <code className="block mt-0.5 font-mono text-xs text-slate-900 truncate">
                      {item.cmd}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCommand(item.id, item.cmd)}
                    aria-label={`Copy command ${item.cmd}`}
                    className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors shrink-0"
                  >
                    {copiedCmd === item.id ? (
                      <Check className="w-4 h-4 text-emerald-700" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span>Surefire XML retained 14 days in CI</span>
            <button
              type="button"
              onClick={() => onOpenFile('run.sh')}
              className="font-medium text-blue-700 hover:underline whitespace-nowrap"
            >
              Inspect run.sh
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
