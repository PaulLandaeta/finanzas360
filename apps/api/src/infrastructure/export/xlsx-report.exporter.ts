import { Injectable } from '@nestjs/common';
import ExcelJS from 'exceljs';
import type { ReportExporter } from '../../domain/report/ports';
import type { MonthlyReport } from '../../domain/report/report';

const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

// Adaptador de exportación a Excel (exceljs).
@Injectable()
export class XlsxReportExporter implements ReportExporter {
  readonly contentType =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  readonly fileExtension = 'xlsx';

  async export(report: MonthlyReport): Promise<Buffer> {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Finanzas 360';

    const summary = wb.addWorksheet('Resumen');
    summary.columns = [
      { header: 'Concepto', key: 'concept', width: 28 },
      { header: 'Monto (BOB)', key: 'amount', width: 18 },
    ];
    summary.addRow({ concept: `Periodo`, amount: `${MONTHS[report.month - 1]} ${report.year}` });
    summary.addRow({ concept: 'Ingresos totales', amount: Number(report.totalIncome) });
    summary.addRow({ concept: 'Gastos totales', amount: Number(report.totalExpense) });
    summary.addRow({ concept: 'Balance neto', amount: Number(report.netBalance) });
    summary.addRow({ concept: 'Ingresos personales', amount: Number(report.incomeByNature.personal) });
    summary.addRow({ concept: 'Ingresos laborales', amount: Number(report.incomeByNature.labor) });
    summary.addRow({ concept: 'Ingresos de negocio', amount: Number(report.incomeByNature.business) });
    summary.getRow(1).font = { bold: true };

    const income = wb.addWorksheet('Ingresos por fuente');
    income.columns = [
      { header: 'Fuente', key: 'source', width: 24 },
      { header: 'Total (BOB)', key: 'total', width: 18 },
    ];
    report.incomeBySource.forEach((s) => income.addRow({ source: s.source, total: Number(s.total) }));
    income.getRow(1).font = { bold: true };

    const expense = wb.addWorksheet('Gastos por categoría');
    expense.columns = [
      { header: 'Categoría', key: 'category', width: 28 },
      { header: 'Total (BOB)', key: 'total', width: 18 },
    ];
    report.expenseByCategory.forEach((c) =>
      expense.addRow({ category: c.categoryName, total: Number(c.total) }),
    );
    expense.getRow(1).font = { bold: true };

    const debts = wb.addWorksheet('Deudas');
    debts.columns = [
      { header: 'Concepto', key: 'concept', width: 28 },
      { header: 'Monto (BOB)', key: 'amount', width: 18 },
    ];
    debts.addRow({ concept: 'Saldo total por pagar', amount: Number(report.debtOutstanding) });
    debts.addRow({ concept: 'Cuota mensual de deudas', amount: Number(report.monthlyDebtInstallment) });
    debts.getRow(1).font = { bold: true };

    const upcoming = wb.addWorksheet('Próximos compromisos');
    upcoming.columns = [
      { header: 'Tipo', key: 'kind', width: 12 },
      { header: 'Concepto', key: 'name', width: 28 },
      { header: 'Vence', key: 'dueDate', width: 14 },
      { header: 'Monto (BOB)', key: 'amount', width: 18 },
    ];
    [
      ...report.upcomingServicePayments.map((p) => ({ ...p, kind: 'Servicio' })),
      ...report.upcomingDebtPayments.map((p) => ({ ...p, kind: 'Cuota' })),
    ]
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .forEach((p) =>
        upcoming.addRow({ kind: p.kind, name: p.name, dueDate: p.dueDate, amount: Number(p.amount) }),
      );
    upcoming.getRow(1).font = { bold: true };

    const buffer = await wb.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }
}
