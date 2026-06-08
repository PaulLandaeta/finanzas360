import { Column } from '@ant-design/charts';
import { App, Button, Card, Form, Input, Modal, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { BusinessStatus } from '@finanzas360/shared';
import {
  useBusinessComparison,
  useBusinesses,
  useCreateBusiness,
  useDeleteBusiness,
  useUpdateBusiness,
  type Business,
  type BusinessPayload,
} from '../../../application/hooks/useBusinesses';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';
import { BUSINESS_STATUS_LABEL, toOptions } from '../../components/labels';

function BusinessModal({
  open,
  editing,
  onClose,
}: {
  open: boolean;
  editing: Business | null;
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm<BusinessPayload>();
  const { message } = App.useApp();
  const createBusiness = useCreateBusiness();
  const updateBusiness = useUpdateBusiness();

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.setFieldsValue({
        name: editing.name,
        type: editing.type,
        description: editing.description ?? undefined,
        status: editing.status,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({ status: BusinessStatus.ACTIVE });
    }
  }, [open, editing, form]);

  async function onOk(): Promise<void> {
    const values = await form.validateFields();
    try {
      if (editing) {
        await updateBusiness.mutateAsync({ id: editing.id, payload: values });
        message.success('Emprendimiento actualizado');
      } else {
        await createBusiness.mutateAsync(values);
        message.success('Emprendimiento creado');
      }
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      title={editing ? 'Editar emprendimiento' : 'Nuevo emprendimiento'}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={createBusiness.isPending || updateBusiness.isPending}
      okText="Guardar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="type" label="Tipo" rules={[{ required: true, message: 'Requerido' }]}>
          <Input placeholder="p. ej. tienda, servicios, freelance" />
        </Form.Item>
        <Form.Item name="status" label="Estado" rules={[{ required: true }]}>
          <Select options={toOptions(BUSINESS_STATUS_LABEL)} />
        </Form.Item>
        <Form.Item name="description" label="Descripción">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function BusinessesPage(): JSX.Element {
  const { message } = App.useApp();
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Business | null>(null);

  const { data: businesses, isLoading } = useBusinesses();
  const { data: comparison } = useBusinessComparison(period.month, period.year);
  const deleteBusiness = useDeleteBusiness();

  const chartData = useMemo(
    () => (comparison ?? []).map((b) => ({ name: b.name, profit: Number(b.profit) })),
    [comparison],
  );
  const profitById = new Map((comparison ?? []).map((b) => [b.businessId, b.profit]));

  async function onDelete(id: string): Promise<void> {
    try {
      await deleteBusiness.mutateAsync(id);
      message.success('Emprendimiento eliminado');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Emprendimientos
        </Typography.Title>
        <Space>
          <PeriodSelector value={period} onChange={setPeriod} />
          <Button
            type="primary"
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            Nuevo
          </Button>
        </Space>
      </Space>

      {chartData.length > 0 && (
        <Card title={`Utilidad por emprendimiento (${period.month}/${period.year})`}>
          <Column
            data={chartData}
            xField="name"
            yField="profit"
            height={260}
            label={{ position: 'top' }}
          />
        </Card>
      )}

      <Table<Business>
        loading={isLoading}
        rowKey="id"
        dataSource={businesses}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Nombre', dataIndex: 'name' },
          { title: 'Tipo', dataIndex: 'type' },
          {
            title: 'Estado',
            dataIndex: 'status',
            render: (s: BusinessStatus) => (
              <Tag color={s === BusinessStatus.ACTIVE ? 'green' : 'default'}>
                {BUSINESS_STATUS_LABEL[s]}
              </Tag>
            ),
          },
          {
            title: `Utilidad (${period.month}/${period.year})`,
            key: 'profit',
            align: 'right',
            render: (_, row) => <MoneyText value={profitById.get(row.id) ?? '0.00'} />,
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
                    setOpen(true);
                  }}
                >
                  Editar
                </Button>
                <Popconfirm
                  title="¿Eliminar emprendimiento?"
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

      <BusinessModal open={open} editing={editing} onClose={() => setOpen(false)} />
    </Space>
  );
}
