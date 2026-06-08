import { App, Button, Card, Col, DatePicker, Form, InputNumber, Modal, Row, Select, Space, Statistic, Table, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { InterestType, LoanStatus, PaymentMethod } from '@finanzas360/shared';
import {
  useAddPayment,
  useLoanSummary,
  useLoans,
  useRefinanceLoan,
  type Loan,
} from '../../../application/hooks/useLoans';
import { apiErrorMessage } from '../../../infrastructure/api/client';
import { MoneyText } from '../../components/money';
import {
  INTEREST_TYPE_LABEL,
  LOAN_STATUS_COLOR,
  LOAN_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  toOptions,
} from '../../components/labels';
import { LoanForm } from './LoanForm';

function PaymentModal({ loan, onClose }: { loan: Loan | null; onClose: () => void }): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const addPayment = useAddPayment();

  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    try {
      await addPayment.mutateAsync({
        loanId: loan!.id,
        payload: {
          amount: Number(v.amount).toFixed(2),
          date: v.date.format('YYYY-MM-DD'),
          paymentMethod: v.paymentMethod,
          ...(v.note ? { note: v.note } : {}),
        },
      });
      message.success('Pago registrado');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={!!loan}
      title={`Registrar pago — ${loan?.borrower ?? ''}`}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={addPayment.isPending}
      okText="Pagar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Typography.Paragraph type="secondary">
        Saldo pendiente: <MoneyText value={loan?.pendingBalance ?? '0'} />
      </Typography.Paragraph>
      <Form form={form} layout="vertical" initialValues={{ paymentMethod: PaymentMethod.CASH, date: dayjs() }}>
        <Form.Item name="amount" label="Monto (BOB)" rules={[{ required: true, message: 'Requerido' }]}>
          <InputNumber min={0.01} precision={2} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item name="date" label="Fecha" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item name="paymentMethod" label="Método" rules={[{ required: true }]}>
          <Select options={toOptions(PAYMENT_METHOD_LABEL)} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function RefinanceModal({ loan, onClose }: { loan: Loan | null; onClose: () => void }): JSX.Element {
  const [form] = Form.useForm();
  const { message } = App.useApp();
  const refinance = useRefinanceLoan();

  async function onOk(): Promise<void> {
    const v = await form.validateFields();
    try {
      await refinance.mutateAsync({
        loanId: loan!.id,
        payload: {
          dueDate: v.dueDate.format('YYYY-MM-DD'),
          interestType: v.interestType,
          interestValue: String(v.interestValue),
        },
      });
      message.success('Préstamo refinanciado');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(apiErrorMessage(error));
    }
  }

  return (
    <Modal
      open={!!loan}
      title={`Refinanciar — ${loan?.borrower ?? ''}`}
      onCancel={onClose}
      onOk={onOk}
      confirmLoading={refinance.isPending}
      okText="Refinanciar"
      cancelText="Cancelar"
      destroyOnClose
    >
      <Typography.Paragraph type="secondary">
        Se cierra este préstamo (refinanciado) y se crea uno nuevo con el capital pendiente:{' '}
        <MoneyText value={loan?.pendingBalance ?? '0'} />.
      </Typography.Paragraph>
      <Form form={form} layout="vertical" initialValues={{ interestType: InterestType.FIXED }}>
        <Form.Item name="dueDate" label="Nueva fecha límite" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} format="YYYY-MM-DD" />
        </Form.Item>
        <Form.Item name="interestType" label="Tipo de interés" rules={[{ required: true }]}>
          <Select options={toOptions(INTEREST_TYPE_LABEL)} />
        </Form.Item>
        <Form.Item name="interestValue" label="Interés" rules={[{ required: true }]}>
          <InputNumber min={0} precision={2} style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export function LoansPage(): JSX.Element {
  const { data: loans, isLoading } = useLoans();
  const { data: summary } = useLoanSummary();
  const [formOpen, setFormOpen] = useState(false);
  const [payLoan, setPayLoan] = useState<Loan | null>(null);
  const [refiLoan, setRefiLoan] = useState<Loan | null>(null);

  const canOperate = (s: LoanStatus): boolean => s === LoanStatus.ACTIVE || s === LoanStatus.OVERDUE;

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>
          Préstamos
        </Typography.Title>
        <Button type="primary" onClick={() => setFormOpen(true)}>
          Nuevo préstamo
        </Button>
      </Space>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Total por cobrar" value={Number(summary?.totalReceivable ?? 0)} precision={2} prefix="Bs" />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Interés esperado" value={Number(summary?.totalExpectedInterest ?? 0)} precision={2} prefix="Bs" />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic title="Préstamos vencidos" value={summary?.overdueLoans.length ?? 0} />
          </Card>
        </Col>
      </Row>

      <Table<Loan>
        loading={isLoading}
        rowKey="id"
        dataSource={loans}
        pagination={false}
        scroll={{ x: 'max-content' }}
        expandable={{
          expandedRowRender: (loan) => (
            <Table
              size="small"
              rowKey="id"
              pagination={false}
              dataSource={loan.payments}
              columns={[
                { title: 'Fecha', dataIndex: 'date' },
                { title: 'Monto', dataIndex: 'amount', render: (a: string) => <MoneyText value={a} /> },
              ]}
            />
          ),
          rowExpandable: (loan) => loan.payments.length > 0,
        }}
        columns={[
          { title: 'Prestatario', dataIndex: 'borrower' },
          { title: 'Capital', dataIndex: 'principal', align: 'right', render: (a: string) => <MoneyText value={a} /> },
          { title: 'Pendiente', dataIndex: 'pendingBalance', align: 'right', render: (a: string) => <MoneyText value={a} /> },
          { title: 'Interés esp.', dataIndex: 'expectedInterest', align: 'right', render: (a: string) => <MoneyText value={a} /> },
          { title: 'Vence', dataIndex: 'dueDate', width: 120 },
          {
            title: 'Estado',
            dataIndex: 'status',
            render: (s: LoanStatus) => <Tag color={LOAN_STATUS_COLOR[s]}>{LOAN_STATUS_LABEL[s]}</Tag>,
          },
          {
            title: 'Acciones',
            key: 'actions',
            render: (_, row) =>
              canOperate(row.status) ? (
                <Space wrap>
                  <Button size="small" onClick={() => setPayLoan(row)}>
                    Pagar
                  </Button>
                  <Button size="small" onClick={() => setRefiLoan(row)}>
                    Refinanciar
                  </Button>
                </Space>
              ) : null,
          },
        ]}
      />

      <LoanForm open={formOpen} onClose={() => setFormOpen(false)} />
      <PaymentModal loan={payLoan} onClose={() => setPayLoan(null)} />
      <RefinanceModal loan={refiLoan} onClose={() => setRefiLoan(null)} />
    </Space>
  );
}
