import { Matches } from 'class-validator';

const RATE_REGEX = /^\d+(\.\d{1,4})?$/;

export class UpdateSettingsDto {
  @Matches(RATE_REGEX, { message: 'usdRate debe ser decimal con hasta 4 decimales' })
  usdRate!: string;
}
