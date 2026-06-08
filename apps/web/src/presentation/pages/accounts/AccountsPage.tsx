import {
  App,
  Button,
  Card,
  Col,
  Form,
  Input,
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
import { useState } from 'react';
import { AccountType } from '@finanzas360/shared';
import {
  useAccounts,
  useCapital,
  useCreateAccount,
  useDeleteAccount,
  type Account,
} from '../../../application/hooks/useAccounts';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { ACCOUNT_TYPE_LABEL, CURRENCY_OPTIONS, toOptions } from '../../components/labels';
import { MoneyText } from '../../components/money';

function AccountModal({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const create = useCreateAccount();
  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    try {
      await create.mutateAsync({ name: v.name, type: v.type, currency: v.currency });
      message.success('Cuenta creada');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }
  return (
    <Modal
      open={open}
      title="Nueva cuenta / banco"
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={create.isPending}
      okText="Guardar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form form={form} layout="vertical" initialValues={{ type: AccountType.BANK, currency: 'BOB' }}>
        <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
          <Input placeholder="BNB, BISA, Yolo, Unión…" />
        </Form.Item>
        <Form.Item name="type" label="Tipo" rules={[{ required: true }]}>
          <Select options={toOptions(ACCOUNT_TYPE_LABEL)} />
        </Form.Item>
        <Form.Item name="currency" label="Moneda" rules={[{ required: true }]}>
          <Select options={CURRENCY_OPTIONS} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function AccountsPage(): JSX.Element {
  const { message } = App.useApp();
  const { data: accounts, isLoading } = useAccounts();
  const { data: capital } = useCapital();
  const remove = useDeleteAccount();
  const [modal, setModal] = useState(false);

  const balanceById = new Map((capital?.accounts ?? []).map((a) => [a.id, a.balanceBob]));

  async function onDelete(id: string): Promise<void> {
    try {
      await remove.mutateAsync(id);
      message.success('Cuenta eliminada (sus movimientos quedan sin cuenta)');
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Cuentas y capital
        </Typography.Title>
        <Button type="primary" onClick={() => setModal(true)}>
          Nueva cuenta
        </Button>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card>
            <Statistic
              title="Capital total (en BOB)"
              value={capital ? Number(capital.totalBob) : 0}
              precision={2}
              prefix="Bs"
            />
          </Card>
        </Col>
      </Row>

      <Card title="Saldo por banco (ingresos − gastos, convertido a BOB)">
        <Table<Account>
          loading={isLoading}
          rowKey="id"
          dataSource={accounts}
          pagination={false}
          scroll={{ x: 'max-content' }}
          locale={{ emptyText: 'Crea tus bancos (BNB, BISA, Yolo, Unión…)' }}
          columns={[
            { title: 'Cuenta', dataIndex: 'name' },
            {
              title: 'Tipo',
              dataIndex: 'type',
              render: (t: Account['type']) => <Tag>{ACCOUNT_TYPE_LABEL[t]}</Tag>,
            },
            {
              title: 'Moneda',
              dataIndex: 'currency',
              render: (c: string) => (c === 'USD' ? <Tag color="gold">USD</Tag> : <Tag>BOB</Tag>),
            },
            {
              title: 'Saldo (BOB)',
              key: 'balance',
              align: 'right',
              render: (_, row) => <MoneyText value={balanceById.get(row.id) ?? '0.00'} />,
            },
            {
              title: 'Acciones',
              key: 'actions',
              render: (_, row) => (
                <Popconfirm
                  title="¿Eliminar cuenta?"
                  description="Sus ingresos y gastos quedarán sin cuenta asignada."
                  okText="Eliminar"
                  cancelText="Cancelar"
                  onConfirm={() => onDelete(row.id)}
                >
                  <Button size="small" danger>
                    Eliminar
                  </Button>
                </Popconfirm>
              ),
            },
          ]}
        />
      </Card>

      <AccountModal open={modal} onClose={() => setModal(false)} />
    </Space>
  );
}
