import { Column } from '@ant-design/charts';
import { App, Button, Card, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { StoreStatus } from '@finanzas360/shared';
import {
  useCreateProduct,
  useCreateStore,
  useProducts,
  useStoreComparison,
  useStores,
  type Product,
} from '../../../application/hooks/useStores';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import { PeriodSelector, type Period } from '../../components/PeriodSelector';
import { SaleForm } from './SaleForm';

function StoreModal({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const createStore = useCreateStore();
  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    try {
      await createStore.mutateAsync({ name: v.name, status: StoreStatus.ACTIVE, ...(v.description ? { description: v.description } : {}) });
      message.success('Tienda creada');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }
  return (
    <Modal open={open} title="Nueva tienda" onCancel={onClose} onOk={onOk} confirmLoading={createStore.isPending} okText="Guardar" cancelText="Cancelar" destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="description" label="Descripción">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function ProductModal({ open, storeId, onClose }: { open: boolean; storeId: string | undefined; onClose: () => void }): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const createProduct = useCreateProduct();
  async function onOk(): Promise<void> {
    if (!storeId) return;
    const v = await form.validateFields();
    try {
      await createProduct.mutateAsync({
        storeId,
        payload: {
          name: v.name,
          purchasePrice: Number(v.purchasePrice).toFixed(2),
          salePrice: Number(v.salePrice).toFixed(2),
          currentStock: v.currentStock,
          minStock: v.minStock,
          ...(v.category ? { category: v.category } : {}),
        },
      });
      message.success('Producto creado');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }
  return (
    <Modal open={open} title="Nuevo producto" onCancel={onClose} onOk={onOk} confirmLoading={createProduct.isPending} okText="Guardar" cancelText="Cancelar" destroyOnClose>
      <Form form={form} layout="vertical" initialValues={{ currentStock: 0, minStock: 0 }}>
        <Form.Item name="name" label="Nombre" rules={[{ required: true, message: 'Requerido' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="purchasePrice" label="Precio de compra (BOB)" rules={[{ required: true }]}>
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="salePrice" label="Precio de venta (BOB)" rules={[{ required: true }]}>
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="currentStock" label="Stock actual" rules={[{ required: true }]}>
          <InputNumber min={0} precision={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="minStock" label="Stock mínimo" rules={[{ required: true }]}>
          <InputNumber min={0} precision={0} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function StoresPage(): JSX.Element {
  const [period, setPeriod] = useState<Period>({ month: 6, year: 2026 });
  const { data: stores } = useStores();
  const [storeId, setStoreId] = useState<string | undefined>();
  const { data: products, isLoading } = useProducts(storeId);
  const { data: comparison } = useStoreComparison(period.month, period.year);
  const [storeModal, setStoreModal] = useState(false);
  const [productModal, setProductModal] = useState(false);
  const [saleModal, setSaleModal] = useState(false);

  useEffect(() => {
    if (!storeId && stores && stores.length > 0) {
      setStoreId(stores[0]!.id);
    }
  }, [stores, storeId]);

  const chartData = useMemo(
    () => (comparison ?? []).map((s) => ({ name: s.name, profit: Number(s.totalProfit) })),
    [comparison],
  );

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Tiendas
        </Typography.Title>
        <Button type="primary" onClick={() => setStoreModal(true)}>
          Nueva tienda
        </Button>
      </Space>

      {chartData.length > 0 && (
        <Card title={`Utilidad por tienda (${period.month}/${period.year})`}>
          <Space style={{ marginBottom: 12 }}>
            <PeriodSelector value={period} onChange={setPeriod} />
          </Space>
          <Column data={chartData} xField="name" yField="profit" height={240} label={{ position: 'top' }} />
        </Card>
      )}

      <Card>
        <Space wrap>
          <Select
            placeholder="Selecciona tienda"
            style={{ width: 220 }}
            value={storeId}
            onChange={setStoreId}
            options={(stores ?? []).map((s) => ({ label: s.name, value: s.id }))}
          />
          <Button disabled={!storeId} onClick={() => setProductModal(true)}>
            Nuevo producto
          </Button>
          <Button type="primary" disabled={!storeId || (products?.length ?? 0) === 0} onClick={() => setSaleModal(true)}>
            Registrar venta
          </Button>
        </Space>
      </Card>

      <Table<Product>
        loading={isLoading}
        rowKey="id"
        dataSource={products}
        pagination={false}
        scroll={{ x: 'max-content' }}
        columns={[
          { title: 'Producto', dataIndex: 'name' },
          { title: 'P. compra', dataIndex: 'purchasePrice', align: 'right', render: (v: string) => <MoneyText value={v} /> },
          { title: 'P. venta', dataIndex: 'salePrice', align: 'right', render: (v: string) => <MoneyText value={v} /> },
          { title: 'Stock', dataIndex: 'currentStock', align: 'right' },
          { title: 'Mínimo', dataIndex: 'minStock', align: 'right' },
          {
            title: 'Alerta',
            key: 'low',
            render: (_, row) => (row.lowStock ? <Tag color="red">Stock bajo</Tag> : <Tag color="green">OK</Tag>),
          },
        ]}
      />

      <StoreModal open={storeModal} onClose={() => setStoreModal(false)} />
      <ProductModal open={productModal} storeId={storeId} onClose={() => setProductModal(false)} />
      <SaleForm open={saleModal} storeId={storeId} products={products ?? []} onClose={() => setSaleModal(false)} />
    </Space>
  );
}
