import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  Min,
} from 'class-validator';
import { IncomeSource, IncomeStatus, PaymentMethod } from '@finanzas360/shared';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const CURRENCIES = ['BOB', 'USD'];

export class CreateIncomeDto {
  @IsEnum(IncomeSource)
  source!: IncomeSource;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount!: string;

  @IsOptional()
  @IsIn(CURRENCIES, { message: 'currency debe ser BOB o USD' })
  currency?: string;

  @Matches(DATE_REGEX, { message: 'date debe tener formato YYYY-MM-DD' })
  date!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsEnum(IncomeStatus)
  status!: IncomeStatus;

  @IsOptional()
  @IsUUID()
  businessId?: string;

  @IsOptional()
  @IsUUID()
  accountId?: string;
}

export class UpdateIncomeDto {
  @IsOptional()
  @IsEnum(IncomeSource)
  source?: IncomeSource;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @Matches(MONEY_REGEX, { message: 'amount debe ser decimal con hasta 2 decimales' })
  amount?: string;

  @IsOptional()
  @IsIn(CURRENCIES, { message: 'currency debe ser BOB o USD' })
  currency?: string;

  @IsOptional()
  @Matches(DATE_REGEX, { message: 'date debe tener formato YYYY-MM-DD' })
  date?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @IsOptional()
  @IsEnum(IncomeStatus)
  status?: IncomeStatus;

  @IsOptional()
  @IsUUID()
  businessId?: string;

  @IsOptional()
  @IsUUID()
  accountId?: string;
}

export class ListIncomeQueryDto {
  @IsOptional()
  @IsEnum(IncomeSource)
  source?: IncomeSource;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @IsEnum(IncomeStatus)
  status?: IncomeStatus;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(12)
  month?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;
}
