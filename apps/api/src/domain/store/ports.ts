import type { StoreStatus } from '@finanzas360/shared';
import type { Product, Sale, Store } from './store';

export const STORE_REPOSITORY = 'STORE_REPOSITORY';

export interface CreateStoreData {
  userId: string;
  name: string;
  description: string | null;
  status: StoreStatus;
}

export interface UpdateStoreData {
  name?: string;
  description?: string | null;
  status?: StoreStatus;
}

export interface CreateProductData {
  storeId: string;
  name: string;
  category: string | null;
  purchasePrice: string;
  salePrice: string;
  currentStock: number;
  minStock: number;
}

export interface RegisterSaleData {
  storeId: string;
  productId: string;
  quantity: number;
  unitPrice: string;
  unitCost: string;
  total: string;
  date: Date;
}

export interface StoreSummary {
  storeId: string;
  name: string;
  totalSales: string;
  totalProfit: string;
}

export interface StoreRepository {
  listStores(userId: string): Promise<Store[]>;
  findStore(id: string, userId: string): Promise<Store | null>;
  createStore(data: CreateStoreData): Promise<Store>;
  updateStore(id: string, userId: string, data: UpdateStoreData): Promise<Store>;

  listProducts(storeId: string, userId: string): Promise<Product[]>;
  findProduct(productId: string, userId: string): Promise<Product | null>;
  createProduct(data: CreateProductData): Promise<Product>;

  // Transaccional: decremento de stock guardado (rechaza si stock insuficiente) + alta de venta.
  registerSale(userId: string, data: RegisterSaleData): Promise<Sale>;

  comparison(userId: string, month?: number, year?: number): Promise<StoreSummary[]>;
}
