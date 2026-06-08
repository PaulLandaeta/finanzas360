import type { StoreStatus } from '@finanzas360/shared';

export interface Store {
  id: string;
  userId: string;
  name: string;
  description: string | null;
  status: StoreStatus;
  createdAt: Date;
}

export interface Product {
  id: string;
  storeId: string;
  name: string;
  category: string | null;
  purchasePrice: string;
  salePrice: string;
  currentStock: number;
  minStock: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Sale {
  id: string;
  storeId: string;
  productId: string;
  quantity: number;
  unitPrice: string;
  unitCost: string;
  total: string;
  date: Date;
  createdAt: Date;
}
