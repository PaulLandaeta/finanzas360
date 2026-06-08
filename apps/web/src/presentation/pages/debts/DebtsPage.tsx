import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Popconfirm,
  Progress,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { DebtStatus, ServicePaymentStatus, SubscriptionFrequency } from '@finanzas360/shared';
import {
  useCancelDebt,
  useCreateDebt,
  useDebtAction,
  useDebtPayments,
  useDebts,
  useDebtSummary,
  usePayInstallment,
  useUpdateDebt,
  type Debt,
  type DebtPayment,
} from '../../../application/hooks/useDebts';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import {
  DEBT_STATUS_COLOR,
  DEBT_STATUS_LABEL,
  SUBSCRIPTION_FREQUENCY_LABEL,
  toOptions,
} from '../../components/labels';

function DebtModal({
  open,
  editing,
  onClose,
}: {
  open: boolean;
  editing: Debt | null;
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const create = useCreateDebt();
  const update = useUpdateDebt();
  const isEdit = editing !== null;

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.setFieldsValue({
        creditor: editing.creditor,
        description: editing.description ?? undefined,
        principal: Number(editing.principal),
        interestRate: editing.interestRate !== null ? Number(editing.interestRate) : undefined,
        installmentAmount: Number(editing.installmentAmount),
        installments: editing.installments,
        frequency: editing.frequency,
        startDate: dayjs(editing.startDate),
      });
    } else {
      form.resetFields();
    }
  }, [open, editing, form]);

  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    const payload = {
      creditor: v.creditor,
      principal: Number(v.principal).toFixed(2),
      installmentAmount: Number(v.installmentAmount).toFixed(2),
      installments: Number(v.installments),
      frequency: v.frequency,
      startDate: v.startDate.format('YYYY-MM-DD'),
      ...(v.description ? { description: v.description } : {}),
      ...(v.interestRate !== undefined && v.interestRate !== null
        ? { interestRate: String(v.interestRate) }
        : {}),
    };
    try {
      if (isEdit) {
        await update.mutateAsync({ id: editing.id, payload });
        message.success('Deuda actualizada');
      } else {
        await create.mutateAsync(payload);
        message.success('Deuda registrada');
      }
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      title={isEdit ? 'Editar deuda' : 'Nueva deuda / financiamiento'}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={create.isPending || update.isPending}
      okText="Guardar"
      cancelText="Cancelar"
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ frequency: SubscriptionFrequency.MONTHLY, startDate: dayjs() }}
      >
        <Form.Item name="creditor" label="Acreedor" rules={[{ required: true, message: 'Requerido' }]}>
          <Input placeholder="Banco, financiera…" />
        </Form.Item>
        <Form.Item name="description" label="Descripción">
          <Input placeholder="Hipoteca casa, crédito auto…" />
        </Form.Item>
        <Form.Item
          name="principal"
          label="Monto financiado (BOB)"
          rules={[{ required: true, message: 'Requerido' }]}
        >
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="interestRate" label="Tasa de interés anual % (opcional)">
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="installmentAmount"
          label="Cuota (BOB)"
          rules={[{ required: true, message: 'Requerido' }]}
        >
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="installments"
          label="Número de cuotas"
          rules={[{ required: true, message: 'Requerido' }]}
        >
          <InputNumber min={1} precision={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="frequency" label="Frecuencia" rules={[{ required: true }]}>
          <Select options={toOptions(SUBSCRIPTION_FREQUENCY_LABEL)} />
        </Form.Item>
        <Form.Item name="startDate" label="Primera cuota" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function PaymentsModal({
  debt,
  onClose,
}: {
  debt: Debt | null;
  onClose: () => void;
}): JSX.Element {
  const { message } = App.useApp();
  const { data: payments, isLoading } = useDebtPayments(debt?.id);
  const pay = usePayInstallment();

  async function doPay(paymentId: string): Promise<void> {
    try {
      await pay.mutateAsync({ paymentId });
      message.success('Cuota pagada');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={debt !== null}
      title={debt ? `Cuotas — ${debt.creditor}` : 'Cuotas'}
      onCancel={onClose}
      footer={null}
      width={640}
      destroyOnClose
    >
      <Table<DebtPayment>
        loading={isLoading}
        rowKey="id"
        size="small"
        dataSource={payments}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Vence', dataIndex: 'dueDate', render: (d: string) => dayjs(d).format('DD/MM/YYYY') },
          { title: 'Cuota', dataIndex: 'amount', align: 'right', render: (v: string) => <MoneyText value={v} /> },
          {
            title: 'Estado',
            dataIndex: 'status',
            render: (s: DebtPayment['status']) =>
              s === ServicePaymentStatus.PAID ? (
                <Tag color="green">Pagada</Tag>
              ) : (
                <Tag color="orange">Pendiente</Tag>
              ),
          },
          {
            title: '',
            key: 'action',
            render: (_, row) =>
              row.status === ServicePaymentStatus.PENDING ? (
                <Popconfirm title="¿Marcar cuota como pagada?" onConfirm={() => doPay(row.id)} okText="Sí" cancelText="No">
                  <Button size="small" type="link">
                    Pagar
                  </Button>
                </Popconfirm>
              ) : null,
          },
        ]}
      />
    </Modal>
  );
}

export function DebtsPage(): JSX.Element {
  const { message } = App.useApp();
  const { data: debts, isLoading } = useDebts();
  const { data: summary } = useDebtSummary();
  const action = useDebtAction();
  const cancel = useCancelDebt();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [paymentsDebt, setPaymentsDebt] = useState<Debt | null>(null);

  function openCreate(): void {
    setEditing(null);
    setModalOpen(true);
  }
  function openEdit(row: Debt): void {
    setEditing(row);
    setModalOpen(true);
  }

  // Mantener la deuda abierta sincronizada con datos frescos.
  const liveDebt = paymentsDebt ? (debts ?? []).find((d) => d.id === paymentsDebt.id) ?? null : null;
  useEffect(() => {
    if (paymentsDebt && liveDebt && liveDebt !== paymentsDebt) setPaymentsDebt(liveDebt);
  }, [liveDebt, paymentsDebt]);

  async function run(id: string, act: 'pause' | 'resume'): Promise<void> {
    try {
      await action.mutateAsync({ id, action: act });
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  async function doCancel(id: string): Promise<void> {
    try {
      await cancel.mutateAsync(id);
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Deudas y financiamientos
        </Typography.Title>
        <Button type="primary" onClick={openCreate}>
          Nueva deuda
        </Button>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Saldo total por pagar"
              value={summary ? Number(summary.totalOutstanding) : 0}
              precision={2}
              prefix="Bs"
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Cuota mensual total"
              value={summary ? Number(summary.monthlyTotal) : 0}
              precision={2}
              prefix="Bs"
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card title="Próximas cuotas" size="small">
            <List
              size="small"
              dataSource={summary?.upcoming ?? []}
              locale={{ emptyText: 'Sin cuotas próximas' }}
              renderItem={(p) => (
                <List.Item>
                  <span>{p.creditor}</span>
                  <Space>
                    <Typography.Text type="secondary">{dayjs(p.dueDate).format('DD/MM')}</Typography.Text>
                    <MoneyText value={p.amount} />
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      <Table<Debt>
        loading={isLoading}
        rowKey="id"
        dataSource={debts}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Acreedor', dataIndex: 'creditor' },
          { title: 'Descripción', dataIndex: 'description', render: (d: string | null) => d ?? '—' },
          {
            title: 'Cuota',
            dataIndex: 'installmentAmount',
            align: 'right',
            render: (v: string) => <MoneyText value={v} />,
          },
          {
            title: 'Saldo',
            dataIndex: 'outstanding',
            align: 'right',
            render: (v: string) => <MoneyText value={v} />,
          },
          {
            title: 'Cuotas',
            key: 'progress',
            render: (_, row) => (
              <Space direction="vertical" size={0} style={{ minWidth: 120 }}>
                <Typography.Text type="secondary">
                  {row.paidInstallments}/{row.installments}
                </Typography.Text>
                <Progress
                  percent={Math.round((row.paidInstallments / row.installments) * 100)}
                  size="small"
                  showInfo={false}
                />
              </Space>
            ),
          },
          {
            title: 'Próxima',
            dataIndex: 'nextDueDate',
            render: (d: string) => dayjs(d).format('DD/MM/YYYY'),
          },
          {
            title: 'Estado',
            dataIndex: 'status',
            render: (s: Debt['status']) => (
              <Tag color={DEBT_STATUS_COLOR[s]}>{DEBT_STATUS_LABEL[s]}</Tag>
            ),
          },
          {
            title: 'Acciones',
            key: 'actions',
            render: (_, row) => (
              <Space>
                <Button size="small" onClick={() => setPaymentsDebt(row)}>
                  Cuotas
                </Button>
                {row.status !== DebtStatus.CANCELLED && row.status !== DebtStatus.PAID && (
                  <Button size="small" onClick={() => openEdit(row)}>
                    Editar
                  </Button>
                )}
                {row.status === DebtStatus.ACTIVE && (
                  <Button size="small" onClick={() => run(row.id, 'pause')}>
                    Pausar
                  </Button>
                )}
                {row.status === DebtStatus.PAUSED && (
                  <Button size="small" onClick={() => run(row.id, 'resume')}>
                    Reanudar
                  </Button>
                )}
                {row.status !== DebtStatus.CANCELLED && row.status !== DebtStatus.PAID && (
                  <Popconfirm
                    title="¿Cancelar el seguimiento de esta deuda?"
                    onConfirm={() => doCancel(row.id)}
                    okText="Sí"
                    cancelText="No"
                  >
                    <Button size="small" danger>
                      Cancelar
                    </Button>
                  </Popconfirm>
                )}
              </Space>
            ),
          },
        ]}
      />

      <DebtModal open={modalOpen} editing={editing} onClose={() => setModalOpen(false)} />
      <PaymentsModal debt={liveDebt} onClose={() => setPaymentsDebt(null)} />
    </Space>
  );
}
