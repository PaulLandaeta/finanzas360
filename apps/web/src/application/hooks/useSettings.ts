import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../infrastructure/api/client';

export interface Settings {
  usdRate: string;
  currency: string;
}

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await api.get<Settings>('/settings')).data,
  });
}

export function useUpdateUsdRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (usdRate: string) => (await api.put<Settings>('/settings', { usdRate })).data,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['settings'] });
      void qc.invalidateQueries({ queryKey: ['incomes'] });
      void qc.invalidateQueries({ queryKey: ['accounts'] });
      void qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
