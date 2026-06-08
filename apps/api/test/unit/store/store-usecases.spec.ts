import { StoreStatus } from '@finanzas360/shared';
import { StoreUseCases } from '../../../src/application/use-cases/store/store.use-cases';
import type { AuditEntry, AuditLogger } from '../../../src/domain/audit/ports';
import type {
  CreateProductData,
  CreateStoreData,
  RegisterSaleData,
  StoreRepository,
  StoreSummary,
  UpdateStoreData,
} from '../../../src/domain/store/ports';
import type { Product, Sale, Store } from '../../../src/domain/store/store';
import { isLowStock, saleProfit } from '../../../src/domain/store/store-math';

class InMemoryStoreRepository implements StoreRepository {
  stores: Store[] = [];
  products: Product[] = [];
  sales: Sale[] = [];
  private seq = 0;

  listStores(userId: string): Promise<Store[]> {
    return Promise.resolve(this.stores.filter((s) => s.userId === userId));
  }
  findStore(id: string, userId: string): Promise<Store | null> {
    return Promise.resolve(this.stores.find((s) => s.id === id && s.userId === userId) ?? null);
  }
  createStore(data: CreateStoreData): Promise<Store> {
    const s: Store = { id: `s-${++this.seq}`, createdAt: new Date(), ...data };
    this.stores.push(s);
    return Promise.resolve(s);
  }
  updateStore(id: string, userId: string, data: UpdateStoreData): Promise<Store> {
    const s = this.stores.find((x) => x.id === id && x.userId === userId)!;
    Object.assign(s, data);
    return Promise.resolve(s);
  }
  listProducts(storeId: string): Promise<Product[]> {
    return Promise.resolve(this.products.filter((p) => p.storeId === storeId));
  }
  findProduct(productId: string, userId: string): Promise<Product | null> {
    const product = this.products.find((p) => p.id === productId);
    if (!product) return Promise.resolve(null);
    const store = this.stores.find((s) => s.id === product.storeId);
    return Promise.resolve(store?.userId === userId ? product : null);
  }
  createProduct(data: CreateProductData): Promise<Product> {
    const p: Product = {
      id: `p-${++this.seq}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...data,
    };
    this.products.push(p);
    return Promise.resolve(p);
  }
  registerSale(_userId: string, data: RegisterSaleData): Promise<Sale> {
    const product = this.products.find((p) => p.id === data.productId)!;
    if (product.currentStock < data.quantity) {
      return Promise.reject(new Error('insufficient'));
    }
    product.currentStock -= data.quantity;
    const sale: Sale = { id: `sale-${++this.seq}`, createdAt: new Date(), ...data };
    this.sales.push(sale);
    return Promise.resolve(sale);
  }
  comparison(): Promise<StoreSummary[]> {
    return Promise.resolve([]);
  }
}

class FakeAuditLogger implements AuditLogger {
  entries: AuditEntry[] = [];
  record(e: AuditEntry): Promise<void> {
    this.entries.push(e);
    return Promise.resolve();
  }
}

const USER = 'user-1';

describe('store-math', () => {
  it('detecta stock bajo', () => {
    expect(isLowStock({ currentStock: 2, minStock: 5 })).toBe(true);
    expect(isLowStock({ currentStock: 5, minStock: 5 })).toBe(false);
  });
  it('calcula utilidad de venta', () => {
    expect(saleProfit('15.00', '10.00', 3).toString()).toBe('15.00');
  });
});

describe('StoreUseCases', () => {
  let repo: InMemoryStoreRepository;
  let uc: StoreUseCases;

  beforeEach(() => {
    repo = new InMemoryStoreRepository();
    uc = new StoreUseCases(repo, new FakeAuditLogger());
  });

  async function setup(stock = 10) {
    const store = await uc.createStore(USER, { name: 'T1', description: null, status: StoreStatus.ACTIVE });
    const product = await uc.createProduct(USER, store.id, {
      name: 'Café',
      category: null,
      purchasePrice: '10.00',
      salePrice: '15.00',
      currentStock: stock,
      minStock: 3,
    });
    return { store, product };
  }

  it('registra una venta, descuenta stock y calcula utilidad', async () => {
    const { store, product } = await setup(10);
    const sale = await uc.registerSale(USER, store.id, { productId: product.id, quantity: 4, date: new Date() });
    expect(sale.total).toBe('60.00');
    expect(uc.profitOf(sale)).toBe('20.00');
    const products = await uc.listProducts(USER, store.id);
    expect(products[0]!.currentStock).toBe(6);
  });

  it('rechaza venta sin stock suficiente', async () => {
    const { store, product } = await setup(2);
    await expect(
      uc.registerSale(USER, store.id, { productId: product.id, quantity: 5, date: new Date() }),
    ).rejects.toThrow('Stock insuficiente');
  });

  it('aísla: no permite vender producto de otro usuario', async () => {
    const { store, product } = await setup(10);
    await expect(
      uc.registerSale('otro', store.id, { productId: product.id, quantity: 1, date: new Date() }),
    ).rejects.toThrow('no encontrad');
  });
});
