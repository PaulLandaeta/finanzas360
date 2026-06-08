import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CategoryKind } from '@finanzas360/shared';
import { api } from '../../infrastructure/api/client';
import type { Category } from '../../domain/types';

export interface CreateCategoryPayload {
  name: string;
  kind: CategoryKind;
  parentId?: string;
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get<Category[]>('/categories')).data,
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateCategoryPayload) =>
      (await api.post<Category>('/categories', payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/categories/${id}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categories'] }),
  });
}
