import { useMemo, useState } from 'react';
import { Check, Copy, Download, Search } from 'lucide-react';
import { PROJECT_FILES, type FileCategory, type ProjectFile } from '../data/projectCatalog';
import { triggerDownload } from '../utils/zipExporter';

interface SourceExplorerViewProps {
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

const CATEGORY_ORDER: FileCategory[] = [
  'Test Suite',
  'Core Service',
  'Configuration',
  'CI & Script',
  'Docs',
];

const JAVA_KEYWORDS = new Set([
  'package', 'import', 'public', 'private', 'protected', 'class', 'interface',
  'record', 'enum', 'void', 'return', 'new', 'if', 'else', 'for', 'try', 'finally',
  'throw', 'throws', 'static', 'final', 'boolean', 'int', 'long', 'double', 'var',
  'true', 'false', 'null', 'this', 'super', 'extends', 'implements', 'instanceof',
]);

function renderHighlightedLine(line: string, language: ProjectFile['language']) {
  if (language === 'java') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/')) {
      return <span className="text-slate-400 italic">{line}</span>;
    }
    const tokens = line.split(/(\s+|"[^"]*"|@[A-Za-z_]\w*|[(){}[\].,;:=<>!&|+-])/g);
    return tokens.map((tok, i) => {
      if (!tok) return null;
      if (tok.startsWith('"') && tok.endsWith('"')) {
        return <span key={i} className="text-emerald-300">{tok}</span>;
      }
      if (tok.startsWith('@') && tok.length > 1) {
        return <span key={i} className="text-amber-300">{tok}</span>;
      }
      if (JAVA_KEYWORDS.has(tok)) {
        return <span key={i} className="text-sky-300 font-medium">{tok}</span>;
      }
      if (/^\d[\d_]*[L]?$/.test(tok)) {
        return <span key={i} className="text-violet-300">{tok}</span>;
      }
      return <span key={i}>{tok}</span>;
    });
  }

  if (language === 'yaml') {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('#')) {
      return <span className="text-slate-400 italic">{line}</span>;
    }
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && !line.trimStart().startsWith('-')) {
      return (
        <>
          <span className="text-sky-300">{line.slice(0, colonIdx)}</span>
          <span className="text-slate-400">:</span>
          <span className="text-emerald-300">{line.slice(colonIdx + 1)}</span>
        </>
      );
    }
    return <span>{line}</span>;
  }

  if (language === 'bash' && line.trimStart().startsWith('#')) {
    return <span className="text-slate-400 italic">{line}</span>;
  }

  if (language === 'xml' && line.trimStart().startsWith('<!--')) {
    return <span className="text-slate-400 italic">{line}</span>;
  }

  if (language === 'markdown') {
    if (line.startsWith('#')) {
      return <span className="text-sky-300 font-semibold">{line}</span>;
    }
    if (line.startsWith('|')) {
      return <span className="text-slate-200">{line}</span>;
    }
  }

  return <span>{line}</span>;
}

export function SourceExplorerView({ selectedPath, onSelectPath }: SourceExplorerViewProps) {
  const [filterText, setFilterText] = useState('');
  const [copied, setCopied] = useState(false);

  const activeFile = useMemo(
    () => PROJECT_FILES.find((f) => f.path === selectedPath) ?? PROJECT_FILES[0],
    [selectedPath]
  );

  const grouped = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const filtered = PROJECT_FILES.filter(
      (f) => !q || f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q)
    );
    return CATEGORY_ORDER.map((category) => ({
      category,
      files: filtered.filter((f) => f.category === category),
    })).filter((g) => g.files.length > 0);
  }, [filterText]);

  const lines = useMemo(() => activeFile.content.replace(/\r\n/g, '\n').split('\n'), [activeFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleDownload = () => {
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, activeFile.name);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Source Files</h1>
        <p className="text-sm text-slate-600">
          Direct view of the actual Maven, Java 21, Spring Boot, JUnit 5, Mockito, YAML, and GitHub Actions files stored in this workspace.
        </p>
      </div>

      <div className="grid lg:grid-cols-[290px_minmax(0,1fr)] bg-white border border-slate-200 rounded-lg overflow-hidden min-h-[620px]">
        {/* Sidebar Tree */}
        <aside className="border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col bg-slate-50/50">
          <div className="p-3 border-b border-slate-200">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search 21 files..."
                aria-label="Search project files"
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-5 max-h-[300px] lg:max-h-[660px]">
            {grouped.length === 0 ? (
              <p className="text-xs text-slate-500 px-2 py-4">No files match "{filterText}".</p>
            ) : (
              grouped.map((group) => (
                <div key={group.category} className="space-y-1">
                  <p className="px-2 text-xs font-semibold text-slate-500">{group.category}</p>
                  {group.files.map((file) => {
                    const active = file.path === activeFile.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => onSelectPath(file.path)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs font-mono transition-colors truncate ${
                          active
                            ? 'bg-blue-700 text-white font-medium'
                            : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-900'
                        }`}
                        title={file.path}
                      >
                        {file.name}
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Code Viewer */}
        <section className="flex flex-col min-w-0">
          <header className="px-5 py-3.5 border-b border-slate-200 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-white">
            <div className="min-w-0">
              <p className="font-mono text-xs font-medium text-slate-900 truncate">{activeFile.path}</p>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {activeFile.summary} · {lines.length} lines
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Download
              </button>
            </div>
          </header>

          <div className="flex-1 bg-slate-950 text-slate-100 overflow-auto max-h-[640px]">
            <table className="w-full font-mono text-xs leading-5 border-collapse">
              <tbody>
                {lines.map((line, idx) => (
                  <tr key={idx} className="hover:bg-slate-900/70">
                    <td className="select-none text-right pr-4 pl-4 py-0 text-slate-500 w-12 align-top tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="pr-5 py-0 whitespace-pre text-slate-100">
                      {renderHighlightedLine(line, activeFile.language)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
