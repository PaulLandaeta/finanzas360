import { Pie } from '@ant-design/charts';
import { Card, Col, Empty, List, Row, Space, Spin, Statistic, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import type { IncomeSource } from '@finanzas360/shared';
import { useDashboard, type UpcomingDue } from '../../../application/hooks/useDashboard';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';
import { INCOME_SOURCE_LABEL } from '../../components/labels';

function UpcomingCard({ title, items }: { title: string; items: UpcomingDue[] }): JSX.Element {
  return (
    <Card title={title} size="small">
      <List
        size="small"
        dataSource={items}
        locale={{ emptyText: 'Sin próximos' }}
        renderItem={(p) => (
          <List.Item>
            <span>{p.name}</span>
            <Space>
              <Typography.Text type="secondary">{dayjs(p.dueDate).format('DD/MM')}</Typography.Text>
              <MoneyText value={p.amount} />
            </Space>
          </List.Item>
        )}
      />
    </Card>
  );
}

export function DashboardPage(): JSX.Element {
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const { data, isLoading } = useDashboard(period.month, period.year);

  const hasData = data && (Number(data.totalIncome) > 0 || Number(data.totalExpense) > 0);
  const incomeData = (data?.incomeBySource ?? []).map((s) => ({
    type: INCOME_SOURCE_LABEL[s.source as IncomeSource],
    value: Number(s.total),
  }));
  const expenseData = (data?.expenseByCategory ?? []).map((c) => ({
    type: c.categoryName,
    value: Number(c.total),
  }));

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Dashboard
        </Typography.Title>
        <PeriodSelector value={period} onChange={setPeriod} />
      </Space>

      {isLoading ? (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <Spin />
        </div>
      ) : (
        <>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Ingresos"
                  value={Number(data?.totalIncome ?? 0)}
                  precision={2}
                  prefix="Bs"
                  valueStyle={{ color: '#3f8600' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Gastos"
                  value={Number(data?.totalExpense ?? 0)}
                  precision={2}
                  prefix="Bs"
                  valueStyle={{ color: '#cf1322' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card>
                <Statistic
                  title="Balance neto"
                  value={Number(data?.netBalance ?? 0)}
                  precision={2}
                  prefix="Bs"
                  valueStyle={{ color: Number(data?.netBalance ?? 0) >= 0 ? '#3f8600' : '#cf1322' }}
                />
              </Card>
            </Col>
          </Row>

          <Card title="Posición patrimonial" size="small">
            <Row gutter={[16, 16]}>
              <Col xs={12} md={6}>
                <Statistic title="Capital en cuentas" value={Number(data?.accountsCapital ?? 0)} precision={2} prefix="Bs" />
              </Col>
              <Col xs={12} md={6}>
                <Statistic title="Por cobrar (préstamos)" value={Number(data?.receivable ?? 0)} precision={2} prefix="Bs" />
              </Col>
              <Col xs={12} md={6}>
                <Statistic
                  title="Deudas por pagar"
                  value={Number(data?.debtOutstanding ?? 0)}
                  precision={2}
                  prefix="Bs"
                  valueStyle={{ color: '#cf1322' }}
                />
              </Col>
              <Col xs={12} md={6}>
                <Statistic
                  title="Patrimonio neto"
                  value={Number(data?.netWorth ?? 0)}
                  precision={2}
                  prefix="Bs"
                  valueStyle={{ color: Number(data?.netWorth ?? 0) >= 0 ? '#3f8600' : '#cf1322' }}
                />
              </Col>
            </Row>
            <Row gutter={[16, 16]} style={{ marginTop: 8 }}>
              <Col xs={12} md={6}>
                <Statistic title="Ingresos por cobrar (pendientes)" value={Number(data?.pendingIncome ?? 0)} precision={2} prefix="Bs" />
              </Col>
              <Col xs={12} md={6}>
                <Statistic title="Cuota mensual de deudas" value={Number(data?.monthlyDebtInstallment ?? 0)} precision={2} prefix="Bs" />
              </Col>
            </Row>
          </Card>

          <Row gutter={[16, 16]}>
            <Col xs={24} md={8}>
              <UpcomingCard title="Próximos servicios" items={data?.upcomingServicePayments ?? []} />
            </Col>
            <Col xs={24} md={8}>
              <UpcomingCard title="Próximas suscripciones" items={data?.upcomingSubscriptions ?? []} />
            </Col>
            <Col xs={24} md={8}>
              <UpcomingCard title="Próximas cuotas de deudas" items={data?.upcomingDebtPayments ?? []} />
            </Col>
          </Row>

          {hasData ? (
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Card title="Ingresos por fuente">
                  {incomeData.length > 0 ? (
                    <Pie
                      data={incomeData}
                      angleField="value"
                      colorField="type"
                      height={260}
                      legend={{ color: { position: 'bottom' } }}
                    />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Sin ingresos" />
                  )}
                </Card>
              </Col>
              <Col xs={24} md={12}>
                <Card title="Gastos por categoría">
                  {expenseData.length > 0 ? (
                    <Pie
                      data={expenseData}
                      angleField="value"
                      colorField="type"
                      height={260}
                      legend={{ color: { position: 'bottom' } }}
                    />
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Sin gastos" />
                  )}
                </Card>
              </Col>
              <Col xs={24}>
                <Card title="Ingresos por naturaleza" size="small">
                  <Row gutter={16}>
                    <Col span={8}>
                      <Statistic title="Personal" value={Number(data?.incomeByNature.personal ?? 0)} precision={2} prefix="Bs" />
                    </Col>
                    <Col span={8}>
                      <Statistic title="Laboral" value={Number(data?.incomeByNature.labor ?? 0)} precision={2} prefix="Bs" />
                    </Col>
                    <Col span={8}>
                      <Statistic title="Negocio" value={Number(data?.incomeByNature.business ?? 0)} precision={2} prefix="Bs" />
                    </Col>
                  </Row>
                </Card>
              </Col>
            </Row>
          ) : (
            <Card>
              <Empty description="Sin movimientos en este periodo. Registra ingresos y gastos para ver el resumen." />
            </Card>
          )}
        </>
      )}
    </Space>
  );
}
