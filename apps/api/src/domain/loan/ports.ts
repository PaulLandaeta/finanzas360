import type { InterestType, PaymentMethod } from '@finanzas360/shared';
import type { Loan } from './loan';

export const LOAN_REPOSITORY = 'LOAN_REPOSITORY';

export interface CreateLoanData {
  userId: string;
  borrower: string;
  principal: string;
  interestType: InterestType;
  interestValue: string;
  date: Date;
  dueDate: Date;
  notes: string | null;
  refinancedFromId: string | null;
}

export interface UpdateLoanData {
  borrower?: string;
  notes?: string | null;
  dueDate?: Date;
}

export interface CreatePaymentData {
  amount: string;
  date: Date;
  paymentMethod: PaymentMethod;
  note: string | null;
}

export interface LoanRepository {
  list(userId: string): Promise<Loan[]>;
  findById(id: string, userId: string): Promise<Loan | null>;
  create(data: CreateLoanData): Promise<Loan>;
  update(id: string, userId: string, data: UpdateLoanData): Promise<Loan>;
  // Persiste el pago y, si markPaid, marca el préstamo como PAID — en una transacción.
  addPayment(
    loanId: string,
    userId: string,
    payment: CreatePaymentData,
    markPaid: boolean,
  ): Promise<Loan>;
  // Cierra el origen (REFINANCED) y crea el nuevo préstamo — en una transacción.
  refinance(originId: string, userId: string, newLoan: CreateLoanData): Promise<Loan>;
}
