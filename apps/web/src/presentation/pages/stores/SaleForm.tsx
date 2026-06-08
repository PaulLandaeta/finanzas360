import { App, DatePicker, Form, InputNumber, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import { useRegisterSale, type Product } from '../../../application/hooks/useStores';
import { apiErrorMessage } from '../../../infrastructure/api/client';

interface FormValues {
  productId: string;
  quantity: number;
  date: dayjs.Dayjs;
}

export function SaleForm({
  open,
  storeId,
  products,
  onClose,
}: {
  open: boolean;
  storeId: string | undefined;
  products: Product[];
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm<FormValues>();
  const { message } = App.useApp();
  const registerSale = useRegisterSale();

  async function onOk(): Promise<void> {
    if (!storeId) return;
    const values = await form.validateFields();
    try {
      await registerSale.mutateAsync({
        storeId,
        payload: {
          productId: values.productId,
          quantity: values.quantity,
          date: values.date.format('YYYY-MM-DD'),
        },
      });
      message.success('Venta registrada');
      form.resetFields();
      onClose();
    } catch (error) {
      // Mensaje claro ante stock insuficiente (409).
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      title="Registrar venta"
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={registerSale.isPending}
      okText="Registrar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form form={form} layout="vertical" initialValues={{ quantity: 1, date: dayjs() }}>
        <Form.Item name="productId" label="Producto" rules={[{ required: true, message: 'Requerido' }]}>
          <Select
            placeholder="Selecciona producto"
            options={products.map((p) => ({
              label: `${p.name} (stock: ${p.currentStock})`,
              value: p.id,
            }))}
          />
        </Form.Item>
        <Form.Item name="quantity" label="Cantidad" rules={[{ required: true, message: 'Requerido' }]}>
          <InputNumber min={1} precision={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="date" label="Fecha" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
