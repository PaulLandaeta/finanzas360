import type { Account } from '../../../domain/account/account';
import type {
  AccountRepository,
  CreateAccountData,
  UpdateAccountData,
} from '../../../domain/account/ports';
import type { SettingsRepository } from '../../../domain/settings/ports';
import { isSupportedCurrency, toBob } from '../../../domain/shared/currency';
import { DomainError, NotFoundError } from '../../../domain/shared/errors';
import { Money } from '../../../domain/shared/money';

export interface AccountBalance {
  id: string;
  name: string;
  type: Account['type'];
  currency: string;
  balanceBob: string; // saldo (ingresos − gastos) consolidado en BOB
}

export interface CapitalSummary {
  accounts: AccountBalance[];
  totalBob: string;
  usdRate: string;
}

export class AccountUseCases {
  constructor(
    private readonly repo: AccountRepository,
    private readonly settings: SettingsRepository,
  ) {}

  list(userId: string): Promise<Account[]> {
    return this.repo.list(userId);
  }

  create(userId: string, input: Omit<CreateAccountData, 'userId'>): Promise<Account> {
    this.assertCurrency(input.currency);
    return this.repo.create({ ...input, userId });
  }

  async update(userId: string, id: string, input: UpdateAccountData): Promise<Account> {
    await this.assertExists(userId, id);
    if (input.currency !== undefined) {
      this.assertCurrency(input.currency);
    }
    return this.repo.update(id, userId, input);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.assertExists(userId, id);
    await this.repo.delete(id, userId);
  }

  // Capital por cuenta: saldo = ingresos − gastos, cada movimiento convertido a BOB.
  async capital(userId: string): Promise<CapitalSummary> {
    const [accounts, incomes, expenses, { usdRate }] = await Promise.all([
      this.repo.list(userId),
      this.repo.incomeTotalsByAccount(userId),
      this.repo.expenseTotalsByAccount(userId),
      this.settings.get(userId),
    ]);

    const balances = new Map<string, Money>();
    for (const acc of accounts) {
      balances.set(acc.id, Money.zero());
    }
    for (const t of incomes) {
      const current = balances.get(t.accountId);
      if (current) balances.set(t.accountId, current.add(toBob(t.total, t.currency, usdRate)));
    }
    for (const t of expenses) {
      const current = balances.get(t.accountId);
      if (current) balances.set(t.accountId, current.subtract(toBob(t.total, t.currency, usdRate)));
    }

    let total = Money.zero();
    const result: AccountBalance[] = accounts.map((acc) => {
      const balance = balances.get(acc.id) ?? Money.zero();
      total = total.add(balance);
      return {
        id: acc.id,
        name: acc.name,
        type: acc.type,
        currency: acc.currency,
        balanceBob: balance.toString(),
      };
    });

    return { accounts: result, totalBob: total.toString(), usdRate };
  }

  private async assertExists(userId: string, id: string): Promise<void> {
    const account = await this.repo.findById(id, userId);
    if (!account) {
      throw new NotFoundError('Cuenta');
    }
  }

  private assertCurrency(currency: string): void {
    if (!isSupportedCurrency(currency)) {
      throw new DomainError('VALIDATION_ERROR', 'Moneda no soportada (use BOB o USD)');
    }
  }
}
