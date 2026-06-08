import { DownloadOutlined, FilePdfOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Row, Space, Statistic, Table, Typography } from 'antd';
import { useState } from 'react';
import {
  useExportReport,
  useMonthlyReport,
  type ExportFormat,
} from '../../../application/hooks/useReports';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { INCOME_SOURCE_LABEL } from '../../components/labels';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';

export function ReportPage(): JSX.Element {
  const { message } = App.useApp();
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const { data: report, isLoading } = useMonthlyReport(period.month, period.year);
  const exportReport = useExportReport();

  async function download(format: ExportFormat): Promise<void> {
    try {
      await exportReport.mutateAsync({ month: period.month, year: period.year, format });
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  const net = report ? Number(report.netBalance) : 0;

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Reporte mensual
        </Typography.Title>
        <Space wrap>
          <PeriodSelector value={period} onChange={setPeriod} />
          <Button
            icon={<FilePdfOutlined />}
            loading={exportReport.isPending}
            onClick={() => download('pdf')}
          >
            PDF
          </Button>
          <Button
            icon={<DownloadOutlined />}
            loading={exportReport.isPending}
            onClick={() => download('xlsx')}
          >
            Excel
          </Button>
        </Space>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card loading={isLoading}>
            <Statistic title="Ingresos" value={report ? Number(report.totalIncome) : 0} precision={2} prefix="Bs" />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card loading={isLoading}>
            <Statistic title="Gastos" value={report ? Number(report.totalExpense) : 0} precision={2} prefix="Bs" />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card loading={isLoading}>
            <Statistic
              title="Balance neto"
              value={net}
              precision={2}
              prefix="Bs"
              valueStyle={{ color: net >= 0 ? '#3f8600' : '#cf1322' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card title="Ingresos por fuente">
            <Table
              loading={isLoading}
              rowKey="source"
              dataSource={report?.incomeBySource}
              pagination={false}
              locale={{ emptyText: 'Sin ingresos' }}
              columns={[
                {
                  title: 'Fuente',
                  dataIndex: 'source',
                  render: (s: keyof typeof INCOME_SOURCE_LABEL) => INCOME_SOURCE_LABEL[s] ?? s,
                },
                { title: 'Total', dataIndex: 'total', align: 'right', render: (v: string) => <MoneyText value={v} /> },
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card title="Gastos por categoría">
            <Table
              loading={isLoading}
              rowKey="categoryId"
              dataSource={report?.expenseByCategory}
              pagination={false}
              locale={{ emptyText: 'Sin gastos' }}
              columns={[
                { title: 'Categoría', dataIndex: 'categoryName' },
                { title: 'Total', dataIndex: 'total', align: 'right', render: (v: string) => <MoneyText value={v} /> },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card title="Deudas" loading={isLoading} size="small">
            <Space direction="vertical" style={{ width: '100%' }}>
              <Statistic
                title="Saldo total por pagar"
                value={report ? Number(report.debtOutstanding) : 0}
                precision={2}
                prefix="Bs"
                valueStyle={{ color: '#cf1322' }}
              />
              <Statistic
                title="Cuota mensual de deudas"
                value={report ? Number(report.monthlyDebtInstallment) : 0}
                precision={2}
                prefix="Bs"
              />
            </Space>
          </Card>
        </Col>
        <Col xs={24} md={16}>
          <Card title="Próximos compromisos (servicios y cuotas)" size="small">
            <Table
              loading={isLoading}
              rowKey={(r: { name: string; dueDate: string }) => `${r.name}-${r.dueDate}`}
              dataSource={[
                ...(report?.upcomingServicePayments ?? []).map((p) => ({ ...p, kind: 'Servicio' })),
                ...(report?.upcomingDebtPayments ?? []).map((p) => ({ ...p, kind: 'Cuota' })),
              ].sort((a, b) => a.dueDate.localeCompare(b.dueDate))}
              pagination={false}
              locale={{ emptyText: 'Sin próximos compromisos' }}
              columns={[
                { title: 'Tipo', dataIndex: 'kind' },
                { title: 'Concepto', dataIndex: 'name' },
                { title: 'Vence', dataIndex: 'dueDate' },
                { title: 'Monto', dataIndex: 'amount', align: 'right', render: (v: string) => <MoneyText value={v} /> },
              ]}
            />
          </Card>
        </Col>
      </Row>
    </Space>
  );
}
