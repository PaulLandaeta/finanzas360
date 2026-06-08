import type { Settings, SettingsRepository } from '../../../domain/settings/ports';
import { DomainError } from '../../../domain/shared/errors';
import { Money } from '../../../domain/shared/money';

export class SettingsUseCases {
  constructor(private readonly repo: SettingsRepository) {}

  get(userId: string): Promise<Settings> {
    return this.repo.get(userId);
  }

  updateUsdRate(userId: string, usdRate: string): Promise<Settings> {
    if (!Money.of(usdRate).isPositive()) {
      throw new DomainError('VALIDATION_ERROR', 'El tipo de cambio debe ser mayor que 0');
    }
    return this.repo.updateUsdRate(userId, usdRate);
  }
}
