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
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { PaymentMethod, SubscriptionFrequency, SubscriptionStatus } from '@finanzas360/shared';
import {
  useCreateSubscription,
  useDeleteSubscription,
  useSubscriptionAction,
  useSubscriptions,
  useSubscriptionSummary,
  type Subscription,
} from '../../../application/hooks/useSubscriptions';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import {
  PAYMENT_METHOD_LABEL,
  SUBSCRIPTION_FREQUENCY_LABEL,
  SUBSCRIPTION_STATUS_COLOR,
  SUBSCRIPTION_STATUS_LABEL,
  toOptions,
} from '../../components/labels';

function SubscriptionModal({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const create = useCreateSubscription();

  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    try {
      await create.mutateAsync({
        name: v.name,
        amount: Number(v.amount).toFixed(2),
        frequency: v.frequency,
        nextPaymentDate: v.nextPaymentDate.format('YYYY-MM-DD'),
        paymentMethod: v.paymentMethod,
        ...(v.category ? { category: v.category } : {}),
      });
      message.success('Suscripción creada');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      title="Nueva suscripción"
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={create.isPending}
      okText="Guardar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ frequency: SubscriptionFrequency.MONTHLY, paymentMethod: PaymentMethod.CARD, nextPaymentDate: dayjs() }}
      >
        <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
          <Input placeholder="Netflix, Spotify…" />
        </Form.Item>
        <Form.Item name="category" label="Categoría">
          <Input placeholder="Entretenimiento, software…" />
        </Form.Item>
        <Form.Item name="amount" label="Monto (BOB)" rules={[{ required: true, message: 'Requerido' }]}>
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="frequency" label="Frecuencia" rules={[{ required: true }]}>
          <Select options={toOptions(SUBSCRIPTION_FREQUENCY_LABEL)} />
        </Form.Item>
        <Form.Item name="nextPaymentDate" label="Próximo pago" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item name="paymentMethod" label="Método de pago" rules={[{ required: true }]}>
          <Select options={toOptions(PAYMENT_METHOD_LABEL)} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function SubscriptionsPage(): JSX.Element {
  const { message } = App.useApp();
  const { data: subscriptions, isLoading } = useSubscriptions();
  const { data: summary } = useSubscriptionSummary();
  const action = useSubscriptionAction();
  const remove = useDeleteSubscription();
  const [modal, setModal] = useState(false);

  async function run(id: string, act: 'pause' | 'cancel' | 'activate'): Promise<void> {
    try {
      await action.mutateAsync({ id, action: act });
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Suscripciones
        </Typography.Title>
        <Button type="primary" onClick={() => setModal(true)}>
          Nueva suscripción
        </Button>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Gasto mensual estimado"
              value={summary ? Number(summary.monthlyTotal) : 0}
              precision={2}
              prefix="Bs"
            />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card>
            <Statistic title="Suscripciones activas" value={summary?.activeCount ?? 0} />
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card title="Próximos pagos" size="small">
            <List
              size="small"
              dataSource={summary?.upcoming ?? []}
              locale={{ emptyText: 'Sin pagos próximos' }}
              renderItem={(p) => (
                <List.Item>
                  <span>{p.name}</span>
                  <Space>
                    <Typography.Text type="secondary">{dayjs(p.nextPaymentDate).format('DD/MM')}</Typography.Text>
                    <MoneyText value={p.amount} />
                  </Space>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>

      <Table<Subscription>
        loading={isLoading}
        rowKey="id"
        dataSource={subscriptions}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Nombre', dataIndex: 'name' },
          {
            title: 'Frecuencia',
            dataIndex: 'frequency',
            render: (f: Subscription['frequency']) => SUBSCRIPTION_FREQUENCY_LABEL[f],
          },
          { title: 'Monto', dataIndex: 'amount', align: 'right', render: (v: string) => <MoneyText value={v} /> },
          {
            title: 'Costo mensual',
            dataIndex: 'monthlyCost',
            align: 'right',
            render: (v: string) => <MoneyText value={v} />,
          },
          {
            title: 'Próximo pago',
            dataIndex: 'nextPaymentDate',
            render: (d: string) => dayjs(d).format('DD/MM/YYYY'),
          },
          {
            title: 'Estado',
            dataIndex: 'status',
            render: (s: Subscription['status']) => (
              <Tag color={SUBSCRIPTION_STATUS_COLOR[s]}>{SUBSCRIPTION_STATUS_LABEL[s]}</Tag>
            ),
          },
          {
            title: 'Acciones',
            key: 'actions',
            render: (_, row) => (
              <Space>
                {row.status === SubscriptionStatus.ACTIVE && (
                  <Button size="small" onClick={() => run(row.id, 'pause')}>
                    Pausar
                  </Button>
                )}
                {row.status === SubscriptionStatus.PAUSED && (
                  <Button size="small" onClick={() => run(row.id, 'activate')}>
                    Reactivar
                  </Button>
                )}
                {row.status !== SubscriptionStatus.CANCELLED && (
                  <Popconfirm title="¿Cancelar suscripción?" onConfirm={() => run(row.id, 'cancel')} okText="Sí" cancelText="No">
                    <Button size="small" danger>
                      Cancelar
                    </Button>
                  </Popconfirm>
                )}
                <Popconfirm
                  title="¿Eliminar definitivamente?"
                  onConfirm={() => remove.mutate(row.id)}
                  okText="Sí"
                  cancelText="No"
                >
                  <Button size="small" type="text" danger>
                    Eliminar
                  </Button>
                </Popconfirm>
              </Space>
            ),
          },
        ]}
      />

      <SubscriptionModal open={modal} onClose={() => setModal(false)} />
    </Space>
  );
}
