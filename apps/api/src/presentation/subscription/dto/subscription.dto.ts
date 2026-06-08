import { IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { PaymentMethod, SubscriptionFrequency, SubscriptionStatus } from '@finanzas360/shared';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateSubscriptionDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsString()
  category?: string;

  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount!: string;

  @IsEnum(SubscriptionFrequency)
  frequency!: SubscriptionFrequency;

  @Matches(DATE_REGEX, { message: 'nextPaymentDate debe tener formato YYYY-MM-DD' })
  nextPaymentDate!: string;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;
}

export class UpdateSubscriptionDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount?: string;

  @IsOptional()
  @IsEnum(SubscriptionFrequency)
  frequency?: SubscriptionFrequency;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'nextPaymentDate debe tener formato YYYY-MM-DD' })
  nextPaymentDate?: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsEnum(SubscriptionStatus)
  status?: SubscriptionStatus;
}
