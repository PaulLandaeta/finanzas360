import { Injectable } from '@nestjs/common';
import PdfPrinter from 'pdfmake';
import type { TableCell, TDocumentDefinitions } from 'pdfmake/interfaces';
import type { ReportExporter } from '../../domain/report/ports';
import type { MonthlyReport } from '../../domain/report/report';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

// Celda con monto alineada a la derecha.
function bs(value: string, bold = false): TableCell {
  return { text: `Bs ${value}`, alignment: 'right', bold };
}

function header(text: string, alignRight = false): TableCell {
  return { text, style: 'th', ...(alignRight ? { alignment: 'right' } : {}) };
}

function emptyRow(text: string): TableCell[] {
  return [{ text, colSpan: 2, italics: true }, {}];
}

// Adaptador de exportación a PDF (pdfmake). Usa las fuentes estándar PDF (Helvetica) para no
// depender de archivos de fuente embebidos.
@Injectable()
export class PdfReportExporter implements ReportExporter {
  readonly contentType = 'application/pdf';
  readonly fileExtension = 'pdf';

  private readonly printer = new PdfPrinter({
    Helvetica: {
      normal: 'Helvetica',
      bold: 'Helvetica-Bold',
      italics: 'Helvetica-Oblique',
      bolditalics: 'Helvetica-BoldOblique',
    },
  });

  export(report: MonthlyReport): Promise<Buffer> {
    const def = this.buildDefinition(report);
    return new Promise<Buffer>((resolve, reject) => {
      const doc = this.printer.createPdfKitDocument(def);
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      doc.end();
    });
  }

  private buildDefinition(report: MonthlyReport): TDocumentDefinitions {
    const summaryBody: TableCell[][] = [
      [header('Resumen'), header('', true)],
      ['Ingresos totales', bs(report.totalIncome)],
      ['Gastos totales', bs(report.totalExpense)],
      [{ text: 'Balance neto', bold: true }, bs(report.netBalance, true)],
    ];

    const incomeBody: TableCell[][] = [
      [header('Fuente'), header('Total', true)],
      ...(report.incomeBySource.length
        ? report.incomeBySource.map((s): TableCell[] => [s.source, bs(s.total)])
        : [emptyRow('Sin ingresos')]),
    ];

    const expenseBody: TableCell[][] = [
      [header('Categoría'), header('Total', true)],
      ...(report.expenseByCategory.length
        ? report.expenseByCategory.map((c): TableCell[] => [c.categoryName, bs(c.total)])
        : [emptyRow('Sin gastos')]),
    ];

    const debtBody: TableCell[][] = [
      [header('Deudas'), header('', true)],
      ['Saldo total por pagar', bs(report.debtOutstanding)],
      ['Cuota mensual de deudas', bs(report.monthlyDebtInstallment)],
    ];

    const upcoming = [
      ...report.upcomingServicePayments.map((p) => ({ ...p, kind: 'Servicio' })),
      ...report.upcomingDebtPayments.map((p) => ({ ...p, kind: 'Cuota' })),
    ].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    const upcomingBody: TableCell[][] = [
      [header('Próximo compromiso'), header('Vence'), header('Monto', true)],
      ...(upcoming.length
        ? upcoming.map((p): TableCell[] => [`${p.kind}: ${p.name}`, p.dueDate, bs(p.amount)])
        : [[{ text: 'Sin próximos', colSpan: 3, italics: true }, {}, {}] as TableCell[]]),
    ];

    return {
      defaultStyle: { font: 'Helvetica', fontSize: 10 },
      content: [
        { text: 'Finanzas 360 — Reporte mensual', style: 'title' },
        { text: `${MONTHS[report.month - 1]} ${report.year}`, style: 'subtitle', margin: [0, 0, 0, 12] },
        {
          style: 'table',
          table: { widths: ['*', 'auto'], body: summaryBody },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 12],
        },
        { text: 'Ingresos por fuente', style: 'h2' },
        {
          style: 'table',
          table: { widths: ['*', 'auto'], body: incomeBody },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 12],
        },
        { text: 'Gastos por categoría', style: 'h2' },
        {
          style: 'table',
          table: { widths: ['*', 'auto'], body: expenseBody },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 12],
        },
        { text: 'Deudas', style: 'h2' },
        {
          style: 'table',
          table: { widths: ['*', 'auto'], body: debtBody },
          layout: 'lightHorizontalLines',
          margin: [0, 0, 0, 12],
        },
        { text: 'Próximos compromisos', style: 'h2' },
        {
          style: 'table',
          table: { widths: ['*', 'auto', 'auto'], body: upcomingBody },
          layout: 'lightHorizontalLines',
        },
      ],
      styles: {
        title: { fontSize: 16, bold: true },
        subtitle: { fontSize: 12, color: '#666666' },
        h2: { fontSize: 12, bold: true, margin: [0, 4, 0, 4] },
        th: { bold: true, fillColor: '#f0f0f0' },
        table: { fontSize: 10 },
      },
    };
  }
}
