import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { StoreStatus } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';

export interface Store {
  id: string;
  name: string;
  description: string | null;
  status: StoreStatus;
  createdAt: string;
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
  lowStock: boolean;
}

export interface StoreSummary {
  storeId: string;
  name: string;
  totalSales: string;
  totalProfit: string;
}

export function useStores() {
  return useQuery({ queryKey: ['stores'], queryFn: async () => (await api.get<Store[]>('/stores')).data });
}

export function useProducts(storeId: string | undefined) {
  return useQuery({
    queryKey: ['stores', storeId, 'products'],
    enabled: !!storeId,
    queryFn: async () => (await api.get<Product[]>(`/stores/${storeId}/products`)).data,
  });
}

export function useStoreComparison(month: number, year: number) {
  return useQuery({
    queryKey: ['stores', 'comparison', month, year],
    queryFn: async () =>
      (await api.get<StoreSummary[]>('/stores/comparison', { params: { month, year } })).data,
  });
}

export function useCreateStore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; description?: string; status: StoreStatus }) =>
      (await api.post<Store>('/stores', payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }),
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      storeId,
      payload,
    }: {
      storeId: string;
      payload: {
        name: string;
        category?: string;
        purchasePrice: string;
        salePrice: string;
        currentStock: number;
        minStock: number;
      };
    }) => (await api.post<Product>(`/stores/${storeId}/products`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }),
  });
}

export function useRegisterSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      storeId,
      payload,
    }: {
      storeId: string;
      payload: { productId: string; quantity: number; date: string };
    }) => (await api.post(`/stores/${storeId}/sales`, payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stores'] }),
  });
}
