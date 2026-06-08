import { App, Button, Card, Popconfirm, Select, Space, Statistic, Table, Tag, Typography } from 'antd';
import { SyncOutlined } from '@ant-design/icons';
import { useMemo, useState } from 'react';
import { CategoryKind, IncomeStatus, type IncomeSource } from '@finanzas360/shared';
import {
  useDeleteIncome,
  useIncomes,
  useReceiveIncome,
  type Income,
} from '../../../application/hooks/useIncomes';
import { useCategories } from '../../../application/hooks/useCategories';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';
import { INCOME_SOURCE_LABEL, INCOME_STATUS_LABEL, toOptions } from '../../components/labels';
import { IncomeForm } from './IncomeForm';

export function IncomesPage(): JSX.Element {
  const { message } = App.useApp();
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const [source, setSource] = useState<IncomeSource | undefined>();
  const [status, setStatus] = useState<IncomeStatus | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);

  const filters = useMemo(
    () => ({ month: period.month, year: period.year, source, status }),
    [period, source, status],
  );
  const { data, isLoading } = useIncomes(filters);
  const { data: categories } = useCategories();
  const incomeCategories = (categories ?? []).filter(
    (c) => c.kind === CategoryKind.INCOME || c.kind === CategoryKind.BOTH,
  );
  const deleteIncome = useDeleteIncome();
  const receiveIncome = useReceiveIncome();

  function openCreate(): void {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(income: Income): void {
    setEditing(income);
    setFormOpen(true);
  }

  async function onDelete(id: string): Promise<void> {
    try {
      await deleteIncome.mutateAsync(id);
      message.success('Ingreso eliminado');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  async function onReceive(id: string): Promise<void> {
    try {
      await receiveIncome.mutateAsync(id);
      message.success('Marcado como recibido');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Ingresos
        </Typography.Title>
        <Button type="primary" onClick={openCreate}>
          Nuevo ingreso
        </Button>
      </Space>

      <Card>
        <Space wrap size="middle">
          <PeriodSelector value={period} onChange={setPeriod} />
          <Select
            allowClear
            placeholder="Fuente"
            style={{ width: 160 }}
            value={source}
            onChange={setSource}
            options={toOptions(INCOME_SOURCE_LABEL)}
          />
          <Select
            allowClear
            placeholder="Estado"
            style={{ width: 140 }}
            value={status}
            onChange={setStatus}
            options={toOptions(INCOME_STATUS_LABEL)}
          />
          <Statistic
            title="Total del periodo (en BOB)"
            value={data ? Number(data.totalAmountBob) : 0}
            precision={2}
            prefix="Bs"
          />
          {data?.totalsByCurrency.some((t) => t.currency === 'USD') && (
            <Typography.Text type="secondary">
              Incluye dólares convertidos a Bs {data?.usdRate}/$
            </Typography.Text>
          )}
        </Space>
      </Card>

      <Table<Income>
        loading={isLoading}
        rowKey="id"
        dataSource={data?.data}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Fecha', dataIndex: 'date', width: 120 },
          {
            title: 'Fuente',
            dataIndex: 'source',
            render: (s: IncomeSource) => INCOME_SOURCE_LABEL[s],
          },
          {
            title: 'Monto',
            dataIndex: 'amount',
            align: 'right',
            render: (amount: string, row) => <MoneyText value={amount} currency={row.currency} />,
          },
          {
            title: 'Moneda',
            dataIndex: 'currency',
            render: (c: string) => (c === 'USD' ? <Tag color="gold">USD</Tag> : <Tag>BOB</Tag>),
          },
          {
            title: 'Estado',
            dataIndex: 'status',
            render: (s: IncomeStatus, row) => (
              <Space size={4}>
                <Tag color={s === IncomeStatus.RECEIVED ? 'green' : 'orange'}>
                  {INCOME_STATUS_LABEL[s]}
                </Tag>
                {row.recurringIncomeId && (
                  <Tag color="blue" icon={<SyncOutlined />}>
                    Auto
                  </Tag>
                )}
              </Space>
            ),
          },
          {
            title: 'Acciones',
            key: 'actions',
            render: (_, row) => (
              <Space wrap>
                {row.status === IncomeStatus.PENDING && (
                  <Button size="small" onClick={() => onReceive(row.id)}>
                    Recibir
                  </Button>
                )}
                <Button size="small" onClick={() => openEdit(row)}>
                  Editar
                </Button>
                <Popconfirm
                  title="¿Eliminar ingreso?"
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

      <IncomeForm
        open={formOpen}
        editing={editing}
        categories={incomeCategories}
        onClose={() => setFormOpen(false)}
      />
    </Space>
  );
}
