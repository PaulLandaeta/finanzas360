import type { DebtPayment } from '../../../src/domain/debt/debt';
import {
  isFullyPaid,
  outstandingBalance,
  paidAmount,
  paidInstallments,
  totalToPay,
} from '../../../src/domain/debt/debt-math';

const payment = (amount: string, status: 'PENDING' | 'PAID'): DebtPayment => ({
  id: 'p',
  debtId: 'd',
  amount,
  currency: 'BOB',
  dueDate: new Date(0),
  paidDate: status === 'PAID' ? new Date(0) : null,
  status,
  note: null,
  createdAt: new Date(0),
});

describe('debt-math', () => {
  it('totalToPay = cuota × nº de cuotas', () => {
    expect(totalToPay('3200.00', 240).toString()).toBe('768000.00');
  });

  it('paidAmount suma solo las cuotas PAGADAS', () => {
    const payments = [payment('3200.00', 'PAID'), payment('3200.00', 'PAID'), payment('3200.00', 'PENDING')];
    expect(paidAmount(payments).toString()).toBe('6400.00');
  });

  it('outstandingBalance = total − pagado', () => {
    const payments = [payment('3200.00', 'PAID'), payment('3200.00', 'PAID')];
    // 3200 × 48 = 153600 ; pagado 6400 ; saldo 147200
    expect(outstandingBalance('3200.00', 48, payments).toString()).toBe('147200.00');
  });

  it('paidInstallments cuenta cuotas pagadas', () => {
    const payments = [payment('1', 'PAID'), payment('1', 'PENDING'), payment('1', 'PAID')];
    expect(paidInstallments(payments)).toBe(2);
  });

  it('isFullyPaid cuando todas las cuotas están pagadas', () => {
    expect(isFullyPaid(2, [payment('1', 'PAID'), payment('1', 'PAID')])).toBe(true);
    expect(isFullyPaid(3, [payment('1', 'PAID'), payment('1', 'PAID')])).toBe(false);
  });
});
