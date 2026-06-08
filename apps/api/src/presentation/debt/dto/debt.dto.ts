import { IsEnum, IsInt, IsOptional, IsPositive, IsString, Matches, MinLength } from 'class-validator';
import { SubscriptionFrequency } from '@finanzas360/shared';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;
const RATE_REGEX = /^\d+(\.\d{1,4})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateDebtDto {
  @IsString()
  @MinLength(1)
  creditor!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @Matches(MONEY_REGEX, { message: 'principal debe ser decimal con hasta 2 decimales' })
  principal!: string;

  @IsOptional()
  @Matches(RATE_REGEX, { message: 'interestRate debe ser numérico' })
  interestRate?: string;

  @Matches(MONEY_REGEX, { message: 'installmentAmount debe ser decimal con hasta 2 decimales' })
  installmentAmount!: string;

  @IsInt()
  @IsPositive()
  installments!: number;

  @IsOptional()
  @IsEnum(SubscriptionFrequency)
  frequency?: SubscriptionFrequency;

  @Matches(DATE_REGEX, { message: 'startDate debe tener formato YYYY-MM-DD' })
  startDate!: string;
}

export class UpdateDebtDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  creditor?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @Matches(MONEY_REGEX, { message: 'principal debe ser decimal con hasta 2 decimales' })
  principal?: string;

  @IsOptional()
  @Matches(RATE_REGEX, { message: 'interestRate debe ser numérico' })
  interestRate?: string | null;

  @IsOptional()
  @Matches(MONEY_REGEX, { message: 'installmentAmount debe ser decimal con hasta 2 decimales' })
  installmentAmount?: string;

  @IsOptional()
  @IsInt()
  @IsPositive()
  installments?: number;

  @IsOptional()
  @IsEnum(SubscriptionFrequency)
  frequency?: SubscriptionFrequency;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'startDate debe tener formato YYYY-MM-DD' })
  startDate?: string;
}

export class PayInstallmentDto {
  @IsOptional()
  @Matches(DATE_REGEX, { message: 'paidDate debe tener formato YYYY-MM-DD' })
  paidDate?: string;
}
