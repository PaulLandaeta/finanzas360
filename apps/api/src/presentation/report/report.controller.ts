import { Controller, Get, Inject, Query, Res, UseGuards } from '@nestjs/common';
import { GetComparison } from '../../application/use-cases/report/get-comparison';
import { GetMonthlyReport } from '../../application/use-cases/report/get-monthly-report';
import { REPORT_PDF_EXPORTER, REPORT_XLSX_EXPORTER, type ReportExporter } from '../../domain/report/ports';
import type { ComparisonReport, MonthlyReport } from '../../domain/report/report';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ComparisonQueryDto, ExportQueryDto, PeriodReportQueryDto, ReportFormat } from './dto/report.dto';

export const GET_MONTHLY_REPORT = 'GET_MONTHLY_REPORT';
export const GET_COMPARISON = 'GET_COMPARISON';

// Interfaz mínima de respuesta binaria para no acoplar a los tipos de Express.
interface BinaryResponse {
  setHeader(name: string, value: string): void;
  end(body: Buffer): void;
}

@Controller('reports')
@UseGuards(JwtAuthGuard)
export class ReportController {
  constructor(
    @Inject(GET_MONTHLY_REPORT) private readonly monthly: GetMonthlyReport,
    @Inject(GET_COMPARISON) private readonly comparison: GetComparison,
    @Inject(REPORT_PDF_EXPORTER) private readonly pdf: ReportExporter,
    @Inject(REPORT_XLSX_EXPORTER) private readonly xlsx: ReportExporter,
  ) {}

  @Get('monthly')
  getMonthly(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PeriodReportQueryDto,
  ): Promise<MonthlyReport> {
    return this.monthly.execute(user.id, query.month, query.year);
  }

  @Get('comparison')
  getComparison(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ComparisonQueryDto,
  ): Promise<ComparisonReport> {
    return this.comparison.execute(user.id, query.month, query.year, query.months ?? 6);
  }

  @Get('export')
  async export(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ExportQueryDto,
    @Res() res: BinaryResponse,
  ): Promise<void> {
    const report = await this.monthly.execute(user.id, query.month, query.year);
    const exporter = query.format === ReportFormat.PDF ? this.pdf : this.xlsx;
    const buffer = await exporter.export(report);
    const filename = `reporte-${query.year}-${String(query.month).padStart(2, '0')}.${exporter.fileExtension}`;
    res.setHeader('Content-Type', exporter.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(buffer.length));
    res.end(buffer);
  }
}
