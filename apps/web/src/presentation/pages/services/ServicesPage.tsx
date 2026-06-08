import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { ServicePaymentStatus, SubscriptionFrequency } from '@finanzas360/shared';
import {
  useCreateService,
  useEditPaymentAmount,
  useMarkPaid,
  useRegisterPayment,
  useServicePayments,
  useServices,
  useUpcomingPayments,
  useUpdateService,
  type HouseholdService,
  type ServicePayment,
  type UpcomingServicePayment,
} from '../../../application/hooks/useServices';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import { SUBSCRIPTION_FREQUENCY_LABEL, toOptions } from '../../components/labels';

function ServiceModal({
  open,
  editing,
  onClose,
}: {
  open: boolean;
  editing: HouseholdService | null;
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm();
  const recurring = Form.useWatch('recurring', form);
  const { message } = App.useApp();
  const create = useCreateService();
  const update = useUpdateService();
  const isEdit = editing !== null;

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        recurring: editing.recurring,
        frequency: editing.frequency ?? SubscriptionFrequency.MONTHLY,
        defaultAmount: editing.defaultAmount !== null ? Number(editing.defaultAmount) : undefined,
        variableAmount: editing.variableAmount,
        startDate: editing.startDate ? dayjs(editing.startDate) : dayjs(),
      });
    } else {
      form.resetFields();
    }
  }, [open, editing, form]);

  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    const payload = {
      name: v.name,
      recurring: !!v.recurring,
      ...(v.recurring
        ? {
            frequency: v.frequency,
            defaultAmount: Number(v.defaultAmount).toFixed(2),
            variableAmount: !!v.variableAmount,
            startDate: v.startDate.format('YYYY-MM-DD'),
          }
        : {}),
    };
    try {
      if (isEdit) {
        await update.mutateAsync({ id: editing.id, payload });
        message.success('Servicio actualizado');
      } else {
        await create.mutateAsync(payload);
        message.success('Servicio creado');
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
      title={isEdit ? 'Editar servicio' : 'Nuevo servicio'}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={create.isPending || update.isPending}
      okText="Guardar"
      cancelText="Cancelar"
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{ recurring: false, frequency: SubscriptionFrequency.MONTHLY, startDate: dayjs() }}
      >
        <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
          <Input placeholder="Luz, Agua, Internet…" />
        </Form.Item>
        <Form.Item
          name="recurring"
          label="Pago recurrente automático"
          valuePropName="checked"
          tooltip="Genera el pago pendiente cada periodo automáticamente"
        >
          <Switch />
        </Form.Item>
        {recurring && (
          <>
            <Form.Item name="frequency" label="Frecuencia" rules={[{ required: true }]}>
              <Select options={toOptions(SUBSCRIPTION_FREQUENCY_LABEL)} />
            </Form.Item>
            <Form.Item
              name="defaultAmount"
              label="Monto estimado (BOB)"
              tooltip="Para servicios fijos (internet) es el monto exacto; para variables (luz/agua) es la estimación a ajustar al pagar"
              rules={[{ required: true, message: 'Requerido' }]}
            >
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item
              name="variableAmount"
              label="El monto cambia mes a mes (luz, agua)"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
            <Form.Item name="startDate" label="Primera fecha de pago" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  );
}

function PaymentModal({
  open,
  serviceId,
  onClose,
}: {
  open: boolean;
  serviceId: string | undefined;
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const register = useRegisterPayment();
  async function onOk(): Promise<void> {
    if (!serviceId) return;
    const v = await form.validateFields();
    try {
      await register.mutateAsync({
        serviceId,
        payload: { amount: Number(v.amount).toFixed(2), dueDate: v.dueDate.format('YYYY-MM-DD') },
      });
      message.success('Pago registrado');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }
  return (
    <Modal open={open} title="Registrar pago" onCancel={onClose} onOk={onOk} confirmLoading={register.isPending} okText="Guardar" cancelText="Cancelar" destroyOnClose>
      <Form form={form} layout="vertical" initialValues={{ dueDate: dayjs() }}>
        <Form.Item name="amount" label="Monto (BOB)" rules={[{ required: true, message: 'Requerido' }]}>
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="dueDate" label="Vencimiento" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function EditAmountModal({
  payment,
  onClose,
}: {
  payment: ServicePayment | null;
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const edit = useEditPaymentAmount();
  useEffect(() => {
    if (payment) form.setFieldsValue({ amount: Number(payment.amount) });
  }, [payment, form]);

  async function onOk(): Promise<void> {
    if (!payment) return;
    const v = await form.validateFields();
    try {
      await edit.mutateAsync({ paymentId: payment.id, amount: Number(v.amount).toFixed(2) });
      message.success('Monto actualizado');
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={payment !== null}
      title="Ajustar monto del pago"
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={edit.isPending}
      okText="Guardar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item name="amount" label="Monto real (BOB)" rules={[{ required: true, message: 'Requerido' }]}>
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function statusTag(status: ServicePayment['status']): JSX.Element {
  return status === ServicePaymentStatus.PAID ? (
    <Tag color="green">Pagado</Tag>
  ) : (
    <Tag color="orange">Pendiente</Tag>
  );
}

export function ServicesPage(): JSX.Element {
  const { message } = App.useApp();
  const { data: services } = useServices();
  const { data: upcoming } = useUpcomingPayments();
  const [serviceId, setServiceId] = useState<string | undefined>();
  const { data: history, isLoading } = useServicePayments(serviceId);
  const markPaid = useMarkPaid();
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<HouseholdService | null>(null);
  const [paymentModal, setPaymentModal] = useState(false);
  const [editPayment, setEditPayment] = useState<ServicePayment | null>(null);

  const selectedService: HouseholdService | undefined = (services ?? []).find(
    (s) => s.id === serviceId,
  );

  function openCreateService(): void {
    setEditingService(null);
    setServiceModalOpen(true);
  }
  function openEditService(): void {
    if (selectedService) {
      setEditingService(selectedService);
      setServiceModalOpen(true);
    }
  }

  useEffect(() => {
    if (!serviceId && services && services.length > 0) {
      setServiceId(services[0]!.id);
    }
  }, [services, serviceId]);

  async function pay(paymentId: string): Promise<void> {
    try {
      await markPaid.mutateAsync({ paymentId });
      message.success('Pago marcado como pagado');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Servicios del hogar
        </Typography.Title>
        <Button type="primary" onClick={openCreateService}>
          Nuevo servicio
        </Button>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={10}>
          <Card title="Próximos pagos pendientes" size="small">
            <Table<UpcomingServicePayment>
              rowKey="id"
              size="small"
              dataSource={upcoming}
              pagination={false}
              locale={{ emptyText: 'Sin pagos pendientes' }}
              columns={[
                { title: 'Servicio', dataIndex: 'serviceName' },
                { title: 'Vence', dataIndex: 'dueDate', render: (d: string) => dayjs(d).format('DD/MM/YYYY') },
                { title: 'Monto', dataIndex: 'amount', align: 'right', render: (v: string) => <MoneyText value={v} /> },
                {
                  title: '',
                  key: 'action',
                  render: (_, row) => (
                    <Popconfirm title="¿Marcar como pagado?" onConfirm={() => pay(row.id)} okText="Sí" cancelText="No">
                      <Button size="small" type="link">
                        Pagar
                      </Button>
                    </Popconfirm>
                  ),
                },
              ]}
            />
          </Card>
        </Col>

        <Col xs={24} md={14}>
          <Card
            title={
              <Space>
                Histórico por servicio
                {selectedService?.recurring && <Tag color="blue">Auto</Tag>}
                {selectedService?.variableAmount && <Tag color="gold">Monto variable</Tag>}
              </Space>
            }
            size="small"
            extra={
              <Space>
                <Select
                  placeholder="Servicio"
                  style={{ width: 180 }}
                  value={serviceId}
                  onChange={setServiceId}
                  options={(services ?? []).map((s) => ({
                    label: s.recurring ? `${s.name} (auto)` : s.name,
                    value: s.id,
                  }))}
                />
                <Button disabled={!serviceId} onClick={openEditService}>
                  Editar
                </Button>
                <Button disabled={!serviceId} onClick={() => setPaymentModal(true)}>
                  Registrar pago
                </Button>
              </Space>
            }
          >
            <Table<ServicePayment>
              loading={isLoading}
              rowKey="id"
              size="small"
              dataSource={history}
              pagination={false}
              scroll={{ x: 'max-content' }}
              columns={[
                { title: 'Vencimiento', dataIndex: 'dueDate', render: (d: string) => dayjs(d).format('DD/MM/YYYY') },
                { title: 'Monto', dataIndex: 'amount', align: 'right', render: (v: string) => <MoneyText value={v} /> },
                { title: 'Estado', dataIndex: 'status', render: statusTag },
                {
                  title: 'Pagado',
                  dataIndex: 'paidDate',
                  render: (d: string | null) => (d ? dayjs(d).format('DD/MM/YYYY') : '—'),
                },
                {
                  title: '',
                  key: 'action',
                  render: (_, row) =>
                    row.status === ServicePaymentStatus.PENDING ? (
                      <Space>
                        <Button size="small" type="link" onClick={() => setEditPayment(row)}>
                          Ajustar
                        </Button>
                        <Popconfirm title="¿Marcar como pagado?" onConfirm={() => pay(row.id)} okText="Sí" cancelText="No">
                          <Button size="small" type="link">
                            Pagar
                          </Button>
                        </Popconfirm>
                      </Space>
                    ) : null,
                },
              ]}
            />
          </Card>
        </Col>
      </Row>

      <ServiceModal
        open={serviceModalOpen}
        editing={editingService}
        onClose={() => setServiceModalOpen(false)}
      />
      <PaymentModal open={paymentModal} serviceId={serviceId} onClose={() => setPaymentModal(false)} />
      <EditAmountModal payment={editPayment} onClose={() => setEditPayment(null)} />
    </Space>
  );
}
