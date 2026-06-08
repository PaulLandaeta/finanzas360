import { IsBoolean, IsEnum, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { SubscriptionFrequency } from '@finanzas360/shared';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class CreateServiceDto {
  @IsString()
  @MinLength(1)
  name!: string;

  // Recurrencia (US12). Si recurring=true, requiere frequency/startDate/defaultAmount.
  @IsOptional()
  @IsBoolean()
  recurring?: boolean;

  @IsOptional()
  @IsEnum(SubscriptionFrequency)
  frequency?: SubscriptionFrequency;

  @IsOptional()
  @Matches(MONEY_REGEX, { message: 'defaultAmount debe ser decimal con hasta 2 decimales' })
  defaultAmount?: string;

  @IsOptional()
  @IsBoolean()
  variableAmount?: boolean;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'startDate debe tener formato YYYY-MM-DD' })
  startDate?: string;
}

export class UpdateServiceDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsBoolean()
  recurring?: boolean;

  @IsOptional()
  @IsEnum(SubscriptionFrequency)
  frequency?: SubscriptionFrequency;

  @IsOptional()
  @Matches(MONEY_REGEX, { message: 'defaultAmount debe ser decimal con hasta 2 decimales' })
  defaultAmount?: string;

  @IsOptional()
  @IsBoolean()
  variableAmount?: boolean;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'startDate debe tener formato YYYY-MM-DD' })
  startDate?: string;
}

export class CreatePaymentDto {
  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount!: string;

  @Matches(DATE_REGEX, { message: 'dueDate debe tener formato YYYY-MM-DD' })
  dueDate!: string;
}

export class EditPaymentDto {
  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount!: string;
}

export class MarkPaidDto {
  @IsOptional()
  @Matches(DATE_REGEX, { message: 'paidDate debe tener formato YYYY-MM-DD' })
  paidDate?: string;
}
