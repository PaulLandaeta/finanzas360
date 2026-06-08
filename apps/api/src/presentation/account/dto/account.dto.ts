import { IsEnum, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import { AccountType } from '@finanzas360/shared';

const CURRENCIES = ['BOB', 'USD'];

export class CreateAccountDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsEnum(AccountType)
  type?: AccountType;

  @IsOptional()
  @IsIn(CURRENCIES, { message: 'currency debe ser BOB o USD' })
  currency?: string;
}

export class UpdateAccountDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  name?: string;

  @IsOptional()
  @IsEnum(AccountType)
  type?: AccountType;

  @IsOptional()
  @IsIn(CURRENCIES, { message: 'currency debe ser BOB o USD' })
  currency?: string;
}
