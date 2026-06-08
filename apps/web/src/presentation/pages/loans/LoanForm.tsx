import { App, DatePicker, Form, Input, InputNumber, Modal, Select } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { InterestType } from '@finanzas360/shared';
import { useCreateLoan, type LoanPayload } from '../../../application/hooks/useLoans';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { INTEREST_TYPE_LABEL, toOptions } from '../../components/labels';

interface FormValues {
  borrower: string;
  principal: number;
  interestType: InterestType;
  interestValue: number;
  range: [dayjs.Dayjs, dayjs.Dayjs];
  notes?: string;
}

export function LoanForm({ open, onClose }: { open: boolean; onClose: () => void }): JSX.Element {
  const [form] = Form.useForm<FormValues>();
  const { message } = App.useApp();
  const createLoan = useCreateLoan();

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ interestType: InterestType.FIXED });
    }
  }, [open, form]);

  async function onOk(): Promise<void> {
    const values = await form.validateFields();
    const payload: LoanPayload = {
      borrower: values.borrower,
      principal: values.principal.toFixed(2),
      interestType: values.interestType,
      interestValue: String(values.interestValue),
      date: values.range[0].format('YYYY-MM-DD'),
      dueDate: values.range[1].format('YYYY-MM-DD'),
      ...(values.notes ? { notes: values.notes } : {}),
    };
    try {
      await createLoan.mutateAsync(payload);
      message.success('Préstamo creado');
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={open}
      title="Nuevo préstamo"
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={createLoan.isPending}
      okText="Guardar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Form form={form} layout="vertical">
        <Form.Item name="borrower" label="Prestatario" rules={[{ required: true, message: 'Requerido' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="principal" label="Monto prestado (BOB)" rules={[{ required: true }]}>
          <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="interestType" label="Tipo de interés" rules={[{ required: true }]}>
          <Select options={toOptions(INTEREST_TYPE_LABEL)} />
        </Form.Item>
        <Form.Item
          name="interestValue"
          label="Interés (monto fijo o % mensual)"
          rules={[{ required: true, message: 'Requerido' }]}
        >
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="range" label="Fecha y fecha límite" rules={[{ required: true, message: 'Requerido' }]}>
          <DatePicker.RangePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item name="notes" label="Observaciones">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
