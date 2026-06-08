import type { MonthlyReport } from './report';

export const REPORT_PDF_EXPORTER = 'REPORT_PDF_EXPORTER';
export const REPORT_XLSX_EXPORTER = 'REPORT_XLSX_EXPORTER';

// Puerto de exportación de reportes. La infraestructura provee adaptadores (PDF, Excel).
export interface ReportExporter {
  readonly contentType: string;
  readonly fileExtension: string;
  export(report: MonthlyReport): Promise<Buffer>;
}
