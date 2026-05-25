import { getNow } from '@/utils/timeUtils';
import { useCallback, useState } from 'react';
import * as XLSX from 'xlsx-js-style';
import { createStyledSheet, type SheetConfig } from '@/utils/excelExport';
import { toast } from '@/components/molecules/Toast';

export interface ReportSheet extends SheetConfig {
  sheetName: string;
}

export interface ExportExcelConfig {
  filename: string;
  sheets: ReportSheet[];
}

export type PdfBuilder = () => Promise<void>;

export interface UseReportExportResult {
  exportToExcel: (config: ExportExcelConfig) => Promise<void>;
  exportToPdf: (build: PdfBuilder) => Promise<void>;
  isExporting: boolean;
}

export function useReportExport(): UseReportExportResult {
  const [isExporting, setIsExporting] = useState(false);

  const exportToExcel = useCallback(async (config: ExportExcelConfig) => {
    if (config.sheets.length === 0) {
      toast.error('Dışa aktarılacak veri yok.');
      return;
    }

    setIsExporting(true);
    try {
      const wb = XLSX.utils.book_new();
      for (const sheet of config.sheets) {
        const ws = createStyledSheet(sheet);
        const safeSheetName = sheet.sheetName.substring(0, 31).replace(/[\\/?*[\]]/g, '_');
        XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
      }
      const dateStamp = getNow().toISOString().split('T')[0];
      const safeFilename = config.filename.endsWith('.xlsx')
        ? config.filename
        : `${config.filename}_${dateStamp}.xlsx`;
      XLSX.writeFile(wb, safeFilename);
      toast.success('Excel raporu başarıyla indirildi');
    } catch (error) {
      console.error('Excel export error:', error);
      toast.error('Excel dışa aktarımı başarısız oldu');
    } finally {
      setIsExporting(false);
    }
  }, []);

  const exportToPdf = useCallback(async (build: PdfBuilder) => {
    setIsExporting(true);
    try {
      await build();
      toast.success('PDF raporu başarıyla indirildi');
    } catch (error) {
      console.error('PDF export error:', error);
      toast.error('PDF dışa aktarımı başarısız oldu');
    } finally {
      setIsExporting(false);
    }
  }, []);

  return { exportToExcel, exportToPdf, isExporting };
}

export default useReportExport;
