'use client';

import { buildReportCsv, downloadTextFile, reportFileName } from '@/lib/csv';
import type { LoanReport } from '@/lib/types';

/** Builds the CSV in the browser from the report already on screen. */
export function ExportCsvButton({ report }: { report: LoanReport }) {
  return (
    <button type="button" onClick={() => downloadTextFile(reportFileName(report), buildReportCsv(report))}>
      Exportar CSV
    </button>
  );
}
