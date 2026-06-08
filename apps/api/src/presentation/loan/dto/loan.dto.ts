import { IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { InterestType, PaymentMethod } from '@finanzas360/shared';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;
const RATE_REGEX = /^\d+(\.\d{1,4})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateLoanDto {
  @IsString()
  @MinLength(1)
  borrower!: string;

  @Matches(MONEY_REGEX, { message: 'principal debe ser decimal con hasta 2 decimales' })
  principal!: string;

  @IsEnum(InterestType)
  interestType!: InterestType;

  @Matches(RATE_REGEX, { message: 'interestValue debe ser numérico' })
  interestValue!: string;

  @Matches(DATE_REGEX, { message: 'date debe tener formato YYYY-MM-DD' })
  date!: string;

  @Matches(DATE_REGEX, { message: 'dueDate debe tener formato YYYY-MM-DD' })
  dueDate!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class UpdateLoanDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  borrower?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'dueDate debe tener formato YYYY-MM-DD' })
  dueDate?: string;
}

export class CreatePaymentDto {
  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount!: string;

  @Matches(DATE_REGEX, { message: 'date debe tener formato YYYY-MM-DD' })
  date!: string;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsString()
  note?: string;
}

export class RefinanceLoanDto {
  @Matches(DATE_REGEX, { message: 'dueDate debe tener formato YYYY-MM-DD' })
  dueDate!: string;

  @IsEnum(InterestType)
  interestType!: InterestType;

  @Matches(RATE_REGEX, { message: 'interestValue debe ser numérico' })
  interestValue!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
