import { App, DatePicker, Form, Input, InputNumber, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { IncomeSource, IncomeStatus, PaymentMethod } from '@finanzas360/shared';
import { useAccounts } from '../../../application/hooks/useAccounts';
import {
  useCreateIncome,
  useUpdateIncome,
  type Income,
  type IncomePayload,
} from '../../../application/hooks/useIncomes';
import type { Category } from '../../../domain/types';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import {
  CURRENCY_OPTIONS,
  INCOME_SOURCE_LABEL,
  INCOME_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  toOptions,
} from '../../components/labels';

interface FormValues {
  source: IncomeSource;
  categoryId?: string;
  amount: number;
  currency: string;
  date: dayjs.Dayjs;
  paymentMethod: PaymentMethod;
  status: IncomeStatus;
  accountId?: string;
  description?: string;
}

export function IncomeForm({
  open,
  editing,
  categories,
  onClose,
}: {
  open: boolean;
  editing: Income | null;
  categories: Category[];
  onClose: () => void;
}): JSX.Element {
  const [form] = Form.useForm<FormValues>();
  const { message } = App.useApp();
  const createIncome = useCreateIncome();
  const updateIncome = useUpdateIncome();
  const { data: accounts } = useAccounts();

  useEffect(() => {
    if (!open) return;
    if (editing) {
      form.setFieldsValue({
        source: editing.source,
        categoryId: editing.categoryId ?? undefined,
        amount: Number(editing.amount),
        currency: editing.currency,
        date: dayjs(editing.date),
        paymentMethod: editing.paymentMethod,
        status: editing.status,
        accountId: editing.accountId ?? undefined,
        description: editing.description ?? undefined,
      });
    } else {
      form.resetFields();
      form.setFieldsValue({
        source: IncomeSource.FREELANCE,
        status: IncomeStatus.RECEIVED,
        paymentMethod: PaymentMethod.CASH,
        currency: 'BOB',
        date: dayjs(),
      });
    }
  }, [open, editing, form]);

  async function onOk(): Promise<void> {
    const values = await form.validateFields();
    const payload: IncomePayload = {
      source: values.source,
      ...(values.categoryId ? { categoryId: values.categoryId } : {}),
      amount: values.amount.toFixed(2),
      currency: values.currency,
      date: values.date.format('YYYY-MM-DD'),
      paymentMethod: values.paymentMethod,
      status: values.status,
      ...(values.accountId ? { accountId: values.accountId } : {}),
      ...(values.description ? { description: values.description } : {}),
    };
    try {
      if (editing) {
        await updateIncome.mutateAsync({ id: editing.id, payload });
        message.success('Ingreso actualizado');
      } else {
        await createIncome.mutateAsync(payload);
        message.success('Ingreso creado');
      }
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      title={editing ? 'Editar ingreso' : 'Nuevo ingreso'}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={createIncome.isPending || updateIncome.isPending}
      okText="Guardar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item name="source" label="Fuente" rules={[{ required: true }]}>
          <Select options={toOptions(INCOME_SOURCE_LABEL)} />
        </Form.Item>
        <Form.Item name="categoryId" label="Categoría">
          <Select
            allowClear
            placeholder="Sin categoría"
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
          />
        </Form.Item>
        <Form.Item name="amount" label="Monto" rules={[{ required: true, message: 'Monto requerido' }]}>
          <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="currency" label="Moneda" rules={[{ required: true }]}>
          <Select options={CURRENCY_OPTIONS} />
        </Form.Item>
        <Form.Item name="accountId" label="¿A qué cuenta/banco entró?">
          <Select
            allowClear
            placeholder="Sin cuenta"
            options={(accounts ?? []).map((a) => ({ label: a.name, value: a.id }))}
          />
        </Form.Item>
        <Form.Item name="date" label="Fecha" rules={[{ required: true, message: 'Fecha requerida' }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item name="paymentMethod" label="Método de pago" rules={[{ required: true }]}>
          <Select options={toOptions(PAYMENT_METHOD_LABEL)} />
        </Form.Item>
        <Form.Item name="status" label="Estado" rules={[{ required: true }]}>
          <Select options={toOptions(INCOME_STATUS_LABEL)} />
        </Form.Item>
        <Form.Item name="description" label="Descripción">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
