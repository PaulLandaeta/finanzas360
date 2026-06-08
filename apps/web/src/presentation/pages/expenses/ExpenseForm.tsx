import { App, DatePicker, Form, Input, InputNumber, Modal, Select, Switch } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { ExpenseType, PaymentMethod } from '@finanzas360/shared';
import {
  useCreateExpense,
  useUpdateExpense,
  type Expense,
  type ExpensePayload,
} from '../../../application/hooks/useExpenses';
import { useAccounts } from '../../../application/hooks/useAccounts';
import { useBusinesses } from '../../../application/hooks/useBusinesses';
import type { Category } from '../../../domain/types';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { EXPENSE_TYPE_LABEL, PAYMENT_METHOD_LABEL, toOptions } from '../../components/labels';

interface FormValues {
  categoryId: string;
  amount: number;
  date: dayjs.Dayjs;
  paymentMethod: PaymentMethod;
  type: ExpenseType;
  businessId?: string;
  accountId?: string;
  forDaughter?: boolean;
  description?: string;
}

export function ExpenseForm({
  open,
  editing,
  categories,
  onClose,
}: {
  open: boolean;
  editing: Expense | null;
  categories: Category[];
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm<FormValues>();
  const { message } = App.useApp();
  const createExpense = useCreateExpense();
  const updateExpense = useUpdateExpense();
  const { data: businesses } = useBusinesses();
  const { data: accounts } = useAccounts();

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.setFieldsValue({
        categoryId: editing.categoryId,
        amount: Number(editing.amount),
        date: dayjs(editing.date),
        paymentMethod: editing.paymentMethod,
        type: editing.type,
        businessId: editing.businessId ?? undefined,
        accountId: editing.accountId ?? undefined,
        forDaughter: editing.forDaughter,
        description: editing.description ?? undefined,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        type: ExpenseType.PERSONAL,
        paymentMethod: PaymentMethod.CASH,
        forDaughter: false,
        date: dayjs(),
      });
    }
  }, [open, editing, form]);

  async function onOk(): Promise<void> {
    const values = await form.validateFields();
    const payload: ExpensePayload = {
      categoryId: values.categoryId,
      amount: values.amount.toFixed(2),
      date: values.date.format('YYYY-MM-DD'),
      paymentMethod: values.paymentMethod,
      type: values.type,
      forDaughter: values.forDaughter ?? false,
      ...(values.businessId ? { businessId: values.businessId } : {}),
      ...(values.accountId ? { accountId: values.accountId } : {}),
      ...(values.description ? { description: values.description } : {}),
    };
    try {
      if (editing) {
        await updateExpense.mutateAsync({ id: editing.id, payload });
        message.success('Gasto actualizado');
      } else {
        await createExpense.mutateAsync(payload);
        message.success('Gasto creado');
      }
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      title={editing ? 'Editar gasto' : 'Nuevo gasto'}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={createExpense.isPending || updateExpense.isPending}
      okText="Guardar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item name="categoryId" label="Categoría" rules={[{ required: true, message: 'Categoría requerida' }]}>
          <Select
            placeholder="Selecciona categoría"
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
          />
        </Form.Item>
        <Form.Item name="amount" label="Monto (BOB)" rules={[{ required: true, message: 'Monto requerido' }]}>
          <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="date" label="Fecha" rules={[{ required: true, message: 'Fecha requerida' }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item name="type" label="Tipo" rules={[{ required: true }]}>
          <Select options={toOptions(EXPENSE_TYPE_LABEL)} />
        </Form.Item>
        <Form.Item name="paymentMethod" label="Método de pago" rules={[{ required: true }]}>
          <Select options={toOptions(PAYMENT_METHOD_LABEL)} />
        </Form.Item>
        <Form.Item name="businessId" label="Emprendimiento (opcional)">
          <Select
            allowClear
            placeholder="Sin emprendimiento"
            options={(businesses ?? []).map((b) => ({ label: b.name, value: b.id }))}
          />
        </Form.Item>
        <Form.Item name="accountId" label="¿De qué cuenta/banco salió?">
          <Select
            allowClear
            placeholder="Sin cuenta"
            options={(accounts ?? []).map((a) => ({ label: a.name, value: a.id }))}
          />
        </Form.Item>
        <Form.Item name="forDaughter" label="¿Gasto de la hija?" valuePropName="checked">
          <Switch />
        </Form.Item>
        <Form.Item name="description" label="Descripción">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
