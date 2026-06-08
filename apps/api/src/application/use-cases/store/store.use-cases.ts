import type { AuditLogger } from '../../../domain/audit/ports';
import type { Product, Sale, Store } from '../../../domain/store/store';
import type {
  CreateProductData,
  CreateStoreData,
  StoreRepository,
  StoreSummary,
  UpdateStoreData,
} from '../../../domain/store/ports';
import { saleProfit } from '../../../domain/store/store-math';
import { ConflictError, DomainError, NotFoundError } from '../../../domain/shared/errors';
import { Money } from '../../../domain/shared/money';

export class StoreUseCases {
  constructor(
    private readonly repo: StoreRepository,
    private readonly audit: AuditLogger,
  ) {}

  listStores(userId: string): Promise<Store[]> {
    return this.repo.listStores(userId);
  }

  createStore(userId: string, input: Omit<CreateStoreData, 'userId'>): Promise<Store> {
    return this.repo.createStore({ ...input, userId });
  }

  async updateStore(userId: string, id: string, input: UpdateStoreData): Promise<Store> {
    await this.assertStore(userId, id);
    return this.repo.updateStore(id, userId, input);
  }

  async listProducts(userId: string, storeId: string): Promise<Product[]> {
    await this.assertStore(userId, storeId);
    return this.repo.listProducts(storeId, userId);
  }

  async createProduct(
    userId: string,
    storeId: string,
    input: Omit<CreateProductData, 'storeId'>,
  ): Promise<Product> {
    await this.assertStore(userId, storeId);
    if (Money.of(input.purchasePrice).isNegative() || Money.of(input.salePrice).isNegative()) {
      throw new DomainError('VALIDATION_ERROR', 'Los precios no pueden ser negativos');
    }
    if (input.currentStock < 0 || input.minStock < 0) {
      throw new DomainError('VALIDATION_ERROR', 'El stock no puede ser negativo');
    }
    return this.repo.createProduct({ ...input, storeId });
  }

  async registerSale(
    userId: string,
    storeId: string,
    input: { productId: string; quantity: number; date: Date },
  ): Promise<Sale> {
    await this.assertStore(userId, storeId);
    if (input.quantity <= 0) {
      throw new DomainError('VALIDATION_ERROR', 'La cantidad debe ser mayor que 0');
    }
    const product = await this.repo.findProduct(input.productId, userId);
    if (!product || product.storeId !== storeId) {
      throw new NotFoundError('Producto');
    }
    if (product.currentStock < input.quantity) {
      throw new ConflictError('Stock insuficiente para registrar la venta');
    }
    const total = Money.of(product.salePrice).multiply(input.quantity).toString();
    const sale = await this.repo.registerSale(userId, {
      storeId,
      productId: product.id,
      quantity: input.quantity,
      unitPrice: product.salePrice,
      unitCost: product.purchasePrice,
      total,
      date: input.date,
    });
    await this.audit.record({
      userId,
      action: 'CREATE',
      entity: 'Sale',
      entityId: sale.id,
      snapshot: { productId: product.id, quantity: input.quantity, total },
    });
    return sale;
  }

  comparison(userId: string, month?: number, year?: number): Promise<StoreSummary[]> {
    return this.repo.comparison(userId, month, year);
  }

  // Utilidad de una venta para la respuesta (no se persiste).
  profitOf(sale: Sale): string {
    return saleProfit(sale.unitPrice, sale.unitCost, sale.quantity).toString();
  }

  private async assertStore(userId: string, storeId: string): Promise<void> {
    const store = await this.repo.findStore(storeId, userId);
    if (!store) {
      throw new NotFoundError('Tienda');
    }
  }
}
