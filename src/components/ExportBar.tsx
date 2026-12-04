import { useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  FileType,
  Printer,
  Table,
  Check,
} from 'lucide-react';
import type { AnalysisResult } from '../types/analysis';
import {
  exportReportToCsv,
  exportReportToExcel,
  exportReportToPdf,
  exportReportToWord,
  printCurrentReport,
} from '../exporters/reportExporters';

interface ExportBarProps {
  result: AnalysisResult;
}

export function ExportBar({ result }: ExportBarProps) {
  const [busyFormat, setBusyFormat] = useState<string | null>(null);
  const [recentFormat, setRecentFormat] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runExport = async (key: string, action: () => void | Promise<void>) => {
    setBusyFormat(key);
    setErrorMsg(null);
    try {
      await action();
      setRecentFormat(key);
      setTimeout(() => setRecentFormat((prev) => (prev === key ? null : prev)), 2500);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : `Gagal mengekspor laporan (${key}).`
      );
    } finally {
      setBusyFormat(null);
    }
  };

  const btnBase =
    'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer disabled:opacity-60';
  const btnNormal =
    'border-slate-200 bg-white text-slate-700 hover:border-[#1E3A6E]/40 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';

  return (
    <div className="no-print space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => runExport('pdf', () => exportReportToPdf(result))}
          disabled={busyFormat !== null}
          className={`${btnBase} border-[#0F2140] bg-[#0F2140] text-white hover:bg-[#162D54] dark:border-sky-600 dark:bg-sky-600 dark:hover:bg-sky-500`}
        >
          {recentFormat === 'pdf' ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <FileText className="h-3.5 w-3.5" />
          )}
          <span>{busyFormat === 'pdf' ? 'Menyiapkan PDF...' : 'Download PDF'}</span>
        </button>

        <button
          type="button"
          onClick={() => runExport('word', () => exportReportToWord(result))}
          disabled={busyFormat !== null}
          className={`${btnBase} ${btnNormal}`}
        >
          {recentFormat === 'word' ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <FileType className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" />
          )}
          <span>{busyFormat === 'word' ? 'Menyiapkan Word...' : 'Download Word'}</span>
        </button>

        <button
          type="button"
          onClick={() => runExport('excel', () => exportReportToExcel(result))}
          disabled={busyFormat !== null}
          className={`${btnBase} ${btnNormal}`}
        >
          {recentFormat === 'excel' ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
          )}
          <span>{busyFormat === 'excel' ? 'Menyiapkan Excel...' : 'Download Excel'}</span>
        </button>

        <button
          type="button"
          onClick={() => runExport('csv', () => exportReportToCsv(result))}
          disabled={busyFormat !== null}
          className={`${btnBase} ${btnNormal}`}
        >
          {recentFormat === 'csv' ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Table className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
          )}
          <span>Download CSV</span>
        </button>

        <button
          type="button"
          onClick={() => printCurrentReport()}
          className={`${btnBase} ${btnNormal}`}
        >
          <Printer className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
          <span>Cetak Laporan</span>
        </button>
      </div>

      {errorMsg && (
        <p className="text-xs text-red-600 dark:text-red-400">{errorMsg}</p>
      )}
    </div>
  );
}
