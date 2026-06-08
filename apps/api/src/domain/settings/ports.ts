export const SETTINGS_REPOSITORY = 'SETTINGS_REPOSITORY';

export interface Settings {
  // Tipo de cambio actual USD→BOB (string decimal, hasta 4 decimales).
  usdRate: string;
  currency: string;
}

export interface SettingsRepository {
  get(userId: string): Promise<Settings>;
  updateUsdRate(userId: string, usdRate: string): Promise<Settings>;
}
