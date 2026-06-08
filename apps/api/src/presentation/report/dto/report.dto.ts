import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';

export class PeriodReportQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month!: number;

  @Type(() => Number)
  @IsInt()
  year!: number;
}

export class ComparisonQueryDto extends PeriodReportQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2)
  @Max(24)
  months?: number;
}

export const ReportFormat = {
  PDF: 'pdf',
  XLSX: 'xlsx',
} as const;
export type ReportFormat = (typeof ReportFormat)[keyof typeof ReportFormat];

export class ExportQueryDto extends PeriodReportQueryDto {
  @IsEnum(ReportFormat)
  format!: ReportFormat;
}
