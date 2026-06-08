import type { InterestType, LoanStatus, PaymentMethod } from '@finanzas360/shared';

export interface LoanPayment {
  id: string;
  loanId: string;
  amount: string;
  date: Date;
  paymentMethod: PaymentMethod;
  note: string | null;
  createdAt: Date;
}

export interface Loan {
  id: string;
  userId: string;
  borrower: string;
  principal: string;
  currency: string;
  interestType: InterestType;
  interestValue: string;
  date: Date;
  dueDate: Date;
  status: LoanStatus; // estado almacenado (ACTIVE/PAID/REFINANCED); OVERDUE es derivado
  notes: string | null;
  refinancedFromId: string | null;
  createdAt: Date;
  updatedAt: Date;
  payments: LoanPayment[];
}
