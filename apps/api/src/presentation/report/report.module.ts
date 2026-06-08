import { Module } from '@nestjs/common';
import { GetComparison } from '../../application/use-cases/report/get-comparison';
import { GetMonthlyReport } from '../../application/use-cases/report/get-monthly-report';
import { DASHBOARD_REPOSITORY, type DashboardRepository } from '../../domain/dashboard/ports';
import { REPORT_PDF_EXPORTER, REPORT_XLSX_EXPORTER } from '../../domain/report/ports';
import { PrismaDashboardRepository } from '../../infrastructure/prisma/dashboard.repository';
import { PdfReportExporter } from '../../infrastructure/export/pdf-report.exporter';
import { XlsxReportExporter } from '../../infrastructure/export/xlsx-report.exporter';
import { GET_COMPARISON, GET_MONTHLY_REPORT, ReportController } from './report.controller';

@Module({
  controllers: [ReportController],
  providers: [
    { provide: DASHBOARD_REPOSITORY, useClass: PrismaDashboardRepository },
    { provide: REPORT_PDF_EXPORTER, useClass: PdfReportExporter },
    { provide: REPORT_XLSX_EXPORTER, useClass: XlsxReportExporter },
    {
      provide: GET_MONTHLY_REPORT,
      useFactory: (repo: DashboardRepository) => new GetMonthlyReport(repo),
      inject: [DASHBOARD_REPOSITORY],
    },
    {
      provide: GET_COMPARISON,
      useFactory: (repo: DashboardRepository) => new GetComparison(repo),
      inject: [DASHBOARD_REPOSITORY],
    },
  ],
})
export class ReportModule {}
