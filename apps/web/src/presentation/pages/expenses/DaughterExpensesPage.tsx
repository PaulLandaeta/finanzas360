import { Column } from '@ant-design/charts';
import { Card, Col, Empty, Row, Space, Statistic, Table, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useDaughterSummary, type CategoryTotal } from '../../../application/hooks/useExpenses';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';

const MONTH_ABBR = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export function DaughterExpensesPage(): JSX.Element {
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const { data: summary, isLoading } = useDaughterSummary(period.month, period.year, 6);

  const chartData = useMemo(
    () =>
      (summary?.evolution ?? []).map((p) => ({
        label: `${MONTH_ABBR[p.month - 1]} ${String(p.year).slice(2)}`,
        total: Number(p.total),
      })),
    [summary],
  );

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Gastos en la hija
        </Typography.Title>
        <PeriodSelector value={period} onChange={setPeriod} />
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card loading={isLoading}>
            <Statistic
              title={`Total ${MONTH_ABBR[period.month - 1]} ${period.year}`}
              value={summary ? Number(summary.monthlyTotal) : 0}
              precision={2}
              prefix="Bs"
            />
          </Card>
        </Col>
        <Col xs={24} md={16}>
          <Card title="Evolución (últimos 6 meses)" loading={isLoading}>
            {chartData.length > 0 ? (
              <Column data={chartData} xField="label" yField="total" height={240} label={{ position: 'top' }} />
            ) : (
              <Empty description="Sin datos" />
            )}
          </Card>
        </Col>
      </Row>

      <Card title="Desglose por categoría">
        <Table<CategoryTotal>
          loading={isLoading}
          rowKey="categoryId"
          dataSource={summary?.byCategory}
          pagination={false}
          locale={{ emptyText: 'Sin gastos de la hija este mes' }}
          columns={[
            { title: 'Categoría', dataIndex: 'categoryName' },
            { title: 'Total', dataIndex: 'total', align: 'right', render: (v: string) => <MoneyText value={v} /> },
          ]}
        />
      </Card>
    </Space>
  );
}
