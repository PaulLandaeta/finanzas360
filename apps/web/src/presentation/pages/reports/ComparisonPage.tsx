import { Line } from '@ant-design/charts';
import { Card, Empty, Space, Table, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useComparison, type ComparisonPoint } from '../../../application/hooks/useReports';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';

const MONTH_ABBR = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function periodLabel(p: { month: number; year: number }): string {
  return `${MONTH_ABBR[p.month - 1]} ${String(p.year).slice(2)}`;
}

export function ComparisonPage(): JSX.Element {
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const { data, isLoading } = useComparison(period.month, period.year, 6);

  const chartData = useMemo(() => {
    const points = data?.points ?? [];
    return points.flatMap((p) => [
      { label: periodLabel(p), tipo: 'Ingresos', monto: Number(p.totalIncome) },
      { label: periodLabel(p), tipo: 'Gastos', monto: Number(p.totalExpense) },
      { label: periodLabel(p), tipo: 'Balance', monto: Number(p.netBalance) },
    ]);
  }, [data]);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Comparativo mensual
        </Typography.Title>
        <PeriodSelector value={period} onChange={setPeriod} />
      </Space>

      <Card title="Tendencia (últimos 6 meses)" loading={isLoading}>
        {chartData.length > 0 ? (
          <Line
            data={chartData}
            xField="label"
            yField="monto"
            seriesField="tipo"
            height={280}
            point={{ size: 4 }}
            legend={{ position: 'top' }}
          />
        ) : (
          <Empty description="Sin datos" />
        )}
      </Card>

      <Card title="Detalle por mes">
        <Table<ComparisonPoint>
          loading={isLoading}
          rowKey={(r) => `${r.year}-${r.month}`}
          dataSource={data?.points}
          pagination={false}
          scroll={{ x: 'max-content' }}
          columns={[
            { title: 'Periodo', key: 'period', render: (_, r) => periodLabel(r) },
            { title: 'Ingresos', dataIndex: 'totalIncome', align: 'right', render: (v: string) => <MoneyText value={v} /> },
            { title: 'Gastos', dataIndex: 'totalExpense', align: 'right', render: (v: string) => <MoneyText value={v} /> },
            { title: 'Balance', dataIndex: 'netBalance', align: 'right', render: (v: string) => <MoneyText value={v} /> },
          ]}
        />
      </Card>
    </Space>
  );
}
