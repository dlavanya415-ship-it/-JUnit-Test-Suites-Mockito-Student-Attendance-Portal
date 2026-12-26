/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Download } from 'lucide-react';
import { OverviewView } from './components/OverviewView';
import { SourceExplorerView } from './components/SourceExplorerView';
import { SimulatorView } from './components/SimulatorView';
import { SecurityTradeoffsView } from './components/SecurityTradeoffsView';
import { buildProjectZipBlob, triggerDownload } from './utils/zipExporter';

type NavTab = 'overview' | 'sources' | 'simulator' | 'security';

const NAV_ITEMS: { key: NavTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'sources', label: 'Source Files' },
  { key: 'simulator', label: 'Simulator' },
  { key: 'security', label: 'Security & Notes' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    'src/test/java/com/portal/attendance/AttendanceTestSuite.java'
  );
  const [exportNotice, setExportNotice] = useState(false);

  const handleOpenFile = (path: string) => {
    setSelectedFilePath(path);
    setActiveTab('sources');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportZip = () => {
    const zipBlob = buildProjectZipBlob();
    triggerDownload(zipBlob, 'student-attendance-portal-qa.zip');
    setExportNotice(true);
    window.setTimeout(() => setExportNotice(false), 2400);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Attendance QA Suite
          </button>

          <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleExportZip}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {exportNotice ? 'Exported ZIP' : 'Export Project'}
          </button>
        </div>

        {/* Mobile Nav Row */}
        <nav className="md:hidden flex items-center gap-4 px-4 pb-2.5 overflow-x-auto" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`py-1 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-blue-700 text-slate-900'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'overview' && (
          <OverviewView onOpenFile={handleOpenFile} onNavigateTab={setActiveTab} />
        )}
        {activeTab === 'sources' && (
          <SourceExplorerView
            selectedPath={selectedFilePath}
            onSelectPath={setSelectedFilePath}
          />
        )}
        {activeTab === 'simulator' && <SimulatorView />}
        {activeTab === 'security' && (
          <SecurityTradeoffsView onOpenFile={handleOpenFile} />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Student Attendance Portal · Java 21 · Spring Boot 3.4.3 · JUnit 5 & Mockito</span>
          <button
            type="button"
            onClick={() => handleOpenFile('README.md')}
            className="text-slate-600 hover:text-slate-900 hover:underline whitespace-nowrap"
          >
            Documentation & Trade-offs
          </button>
        </div>
      </footer>
    </div>
  );
}
