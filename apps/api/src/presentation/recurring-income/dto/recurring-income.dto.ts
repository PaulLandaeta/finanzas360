import { IsEnum, IsOptional, IsString, IsUUID, Matches } from 'class-validator';
import { IncomeSource, PaymentMethod, SubscriptionFrequency } from '@finanzas360/shared';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateRecurringIncomeDto {
  @IsEnum(IncomeSource)
  source!: IncomeSource;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsUUID()
  businessId?: string;

  @IsOptional()
  @IsUUID()
  accountId?: string;

  @IsEnum(SubscriptionFrequency)
  frequency!: SubscriptionFrequency;

  @Matches(DATE_REGEX, { message: 'startDate debe tener formato YYYY-MM-DD' })
  startDate!: string;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'endDate debe tener formato YYYY-MM-DD' })
  endDate?: string;
}

export class UpdateRecurringIncomeDto {
  @IsOptional()
  @IsEnum(IncomeSource)
  source?: IncomeSource;

  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsOptional()
  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsUUID()
  businessId?: string | null;

  @IsOptional()
  @IsUUID()
  accountId?: string | null;

  @IsOptional()
  @IsEnum(SubscriptionFrequency)
  frequency?: SubscriptionFrequency;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'startDate debe tener formato YYYY-MM-DD' })
  startDate?: string;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'endDate debe tener formato YYYY-MM-DD' })
  endDate?: string | null;
}
