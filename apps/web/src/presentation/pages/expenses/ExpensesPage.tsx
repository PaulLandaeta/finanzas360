import { App, Button, Card, Popconfirm, Select, Space, Statistic, Table, Tag, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { CategoryKind, type ExpenseType } from '@finanzas360/shared';
import {
  useDeleteExpense,
  useExpenses,
  type Expense,
} from '../../../application/hooks/useExpenses';
import { useCategories } from '../../../application/hooks/useCategories';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';
import { EXPENSE_TYPE_LABEL, toOptions } from '../../components/labels';
import { ExpenseForm } from './ExpenseForm';

export function ExpensesPage(): JSX.Element {
  const { message } = App.useApp();
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const [type, setType] = useState<ExpenseType | undefined>();
  const [categoryId, setCategoryId] = useState<string | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const filters = useMemo(
    () => ({ month: period.month, year: period.year, type, categoryId }),
    [period, type, categoryId],
  );
  const { data, isLoading } = useExpenses(filters);
  const { data: categories } = useCategories();
  const expenseCategories = (categories ?? []).filter(
    (c) => c.kind === CategoryKind.EXPENSE || c.kind === CategoryKind.BOTH,
  );
  const deleteExpense = useDeleteExpense();
  const categoryName = (id: string): string =>
    (categories ?? []).find((c) => c.id === id)?.name ?? '—';

  async function onDelete(id: string): Promise<void> {
    try {
      await deleteExpense.mutateAsync(id);
      message.success('Gasto eliminado');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Gastos
        </Typography.Title>
        <Button
          type="primary"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          Nuevo gasto
        </Button>
      </Space>

      <Card>
        <Space wrap size="middle">
          <PeriodSelector value={period} onChange={setPeriod} />
          <Select
            allowClear
            placeholder="Categoría"
            style={{ width: 180 }}
            value={categoryId}
            onChange={setCategoryId}
            options={expenseCategories.map((c) => ({ label: c.name, value: c.id }))}
          />
          <Select
            allowClear
            placeholder="Tipo"
            style={{ width: 140 }}
            value={type}
            onChange={setType}
            options={toOptions(EXPENSE_TYPE_LABEL)}
          />
          <Statistic
            title="Total del periodo"
            value={data ? Number(data.totalAmount) : 0}
            precision={2}
            prefix="Bs"
          />
        </Space>
      </Card>

      {data && data.totalsByCategory.length > 0 && (
        <Card title="Total por categoría" size="small">
          <Space wrap>
            {data.totalsByCategory.map((c) => (
              <Tag key={c.categoryId} color="blue">
                {c.categoryName}: <MoneyText value={c.total} />
              </Tag>
            ))}
          </Space>
        </Card>
      )}

      <Table<Expense>
        loading={isLoading}
        rowKey="id"
        dataSource={data?.data}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Fecha', dataIndex: 'date', width: 120 },
          { title: 'Categoría', dataIndex: 'categoryId', render: (id: string) => categoryName(id) },
          {
            title: 'Tipo',
            dataIndex: 'type',
            render: (t: ExpenseType) => EXPENSE_TYPE_LABEL[t],
          },
          {
            title: 'Monto',
            dataIndex: 'amount',
            align: 'right',
            render: (amount: string) => <MoneyText value={amount} />,
          },
          {
            title: 'Hija',
            dataIndex: 'forDaughter',
            render: (v: boolean) => (v ? <Tag color="magenta">Hija</Tag> : null),
          },
          {
            title: 'Acciones',
            key: 'actions',
            render: (_, row) => (
              <Space wrap>
                <Button
                  size="small"
                  onClick={() => {
                    setEditing(row);
                    setFormOpen(true);
                  }}
                >
                  Editar
                </Button>
                <Popconfirm
                  title="¿Eliminar gasto?"
                  okText="Eliminar"
                  cancelText="Cancelar"
                  onConfirm={() => onDelete(row.id)}
                >
                  <Button size="small" danger>
                    Eliminar
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <ExpenseForm
        open={formOpen}
        editing={editing}
        categories={expenseCategories}
        onClose={() => setFormOpen(false)}
      />
    </Space>
  );
}
