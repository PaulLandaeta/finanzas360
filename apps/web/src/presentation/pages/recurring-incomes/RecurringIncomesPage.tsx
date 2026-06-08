import {
  App,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import {
  IncomeSource,
  PaymentMethod,
  SubscriptionFrequency,
  SubscriptionStatus,
} from '@finanzas360/shared';
import {
  useCancelRecurringIncome,
  useCreateRecurringIncome,
  useRecurringIncomeAction,
  useRecurringIncomes,
  useUpdateRecurringIncome,
  type RecurringIncome,
} from '../../../application/hooks/useRecurringIncomes';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import {
  INCOME_SOURCE_LABEL,
  PAYMENT_METHOD_LABEL,
  SUBSCRIPTION_FREQUENCY_LABEL,
  SUBSCRIPTION_STATUS_COLOR,
  SUBSCRIPTION_STATUS_LABEL,
  toOptions,
} from '../../components/labels';

function RecurringIncomeModal({
  open,
  editing,
  onClose,
}: {
  open: boolean;
  editing: RecurringIncome | null;
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const create = useCreateRecurringIncome();
  const update = useUpdateRecurringIncome();
  const isEdit = editing !== null;

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.setFieldsValue({
        source: editing.source,
        description: editing.description ?? undefined,
        amount: Number(editing.amount),
        frequency: editing.frequency,
        paymentMethod: editing.paymentMethod,
        startDate: dayjs(editing.startDate),
        endDate: editing.endDate ? dayjs(editing.endDate) : null,
      });
    } else {
      form.resetFields();
    }
  }, [open, editing, form]);

  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    const payload = {
      source: v.source,
      amount: Number(v.amount).toFixed(2),
      paymentMethod: v.paymentMethod,
      frequency: v.frequency,
      startDate: v.startDate.format('YYYY-MM-DD'),
      ...(v.description ? { description: v.description } : {}),
      ...(v.endDate ? { endDate: v.endDate.format('YYYY-MM-DD') } : {}),
    };
    try {
      if (isEdit) {
        await update.mutateAsync({ id: editing.id, payload });
        message.success('Ingreso recurrente actualizado');
      } else {
        await create.mutateAsync(payload);
        message.success('Ingreso recurrente creado');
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
      title={isEdit ? 'Editar ingreso recurrente' : 'Nuevo ingreso recurrente'}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={create.isPending || update.isPending}
      okText="Guardar"
      cancelText="Cancelar"
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          source: IncomeSource.BUSINESS,
          frequency: SubscriptionFrequency.MONTHLY,
          paymentMethod: PaymentMethod.BANK_TRANSFER,
          startDate: dayjs(),
        }}
      >
        <Form.Item name="source" label="Fuente" rules={[{ required: true }]}>
          <Select options={toOptions(INCOME_SOURCE_LABEL)} />
        </Form.Item>
        <Form.Item name="description" label="Descripción">
          <Input placeholder="Sueldo, alquiler cobrado…" />
        </Form.Item>
        <Form.Item
          name="amount"
          label="Monto (BOB)"
          rules={[{ required: true, message: 'Requerido' }]}
        >
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="frequency" label="Frecuencia" rules={[{ required: true }]}>
          <Select options={toOptions(SUBSCRIPTION_FREQUENCY_LABEL)} />
        </Form.Item>
        <Form.Item name="paymentMethod" label="Método de pago" rules={[{ required: true }]}>
          <Select options={toOptions(PAYMENT_METHOD_LABEL)} />
        </Form.Item>
        <Form.Item name="startDate" label="Primera fecha" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item
          name="endDate"
          label="Fecha de fin (opcional)"
          tooltip="Déjala vacía para repetir indefinidamente"
        >
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function RecurringIncomesPage(): JSX.Element {
  const { message } = App.useApp();
  const { data: items, isLoading } = useRecurringIncomes();
  const action = useRecurringIncomeAction();
  const cancel = useCancelRecurringIncome();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RecurringIncome | null>(null);

  function openCreate(): void {
    setEditing(null);
    setModalOpen(true);
  }
  function openEdit(row: RecurringIncome): void {
    setEditing(row);
    setModalOpen(true);
  }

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
          Ingresos recurrentes
        </Typography.Title>
        <Button type="primary" onClick={openCreate}>
          Nuevo recurrente
        </Button>
      </Space>

      <Typography.Paragraph type="secondary" style={{ margin: 0 }}>
        Cada periodo se crea automáticamente un ingreso en estado <Tag color="orange">Pendiente</Tag>
        que confirmas desde la pantalla de Ingresos cuando el dinero llegue.
      </Typography.Paragraph>

      <Table<RecurringIncome>
        loading={isLoading}
        rowKey="id"
        dataSource={items}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          {
            title: 'Fuente',
            dataIndex: 'source',
            render: (s: RecurringIncome['source']) => INCOME_SOURCE_LABEL[s],
          },
          { title: 'Descripción', dataIndex: 'description', render: (d: string | null) => d ?? '—' },
          {
            title: 'Monto',
            dataIndex: 'amount',
            align: 'right',
            render: (v: string) => <MoneyText value={v} />,
          },
          {
            title: 'Frecuencia',
            dataIndex: 'frequency',
            render: (f: RecurringIncome['frequency']) => SUBSCRIPTION_FREQUENCY_LABEL[f],
          },
          {
            title: 'Próxima generación',
            dataIndex: 'nextRunDate',
            render: (d: string) => dayjs(d).format('DD/MM/YYYY'),
          },
          {
            title: 'Fin',
            dataIndex: 'endDate',
            render: (d: string | null) => (d ? dayjs(d).format('DD/MM/YYYY') : 'Indefinido'),
          },
          {
            title: 'Estado',
            dataIndex: 'status',
            render: (s: RecurringIncome['status']) => (
              <Tag color={SUBSCRIPTION_STATUS_COLOR[s]}>{SUBSCRIPTION_STATUS_LABEL[s]}</Tag>
            ),
          },
          {
            title: 'Acciones',
            key: 'actions',
            render: (_, row) => (
              <Space>
                {row.status !== SubscriptionStatus.CANCELLED && (
                  <Button size="small" onClick={() => openEdit(row)}>
                    Editar
                  </Button>
                )}
                {row.status === SubscriptionStatus.ACTIVE && (
                  <Button size="small" onClick={() => run(row.id, 'pause')}>
                    Pausar
                  </Button>
                )}
                {row.status === SubscriptionStatus.PAUSED && (
                  <Button size="small" onClick={() => run(row.id, 'resume')}>
                    Reanudar
                  </Button>
                )}
                {row.status !== SubscriptionStatus.CANCELLED && (
                  <Popconfirm
                    title="¿Cancelar la recurrencia? Los ingresos ya generados se conservan."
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

      <RecurringIncomeModal
        open={modalOpen}
        editing={editing}
        onClose={() => setModalOpen(false)}
      />
    </Space>
  );
}
