import axios, { type AxiosInstance } from 'axios';

const TOKEN_KEY = 'finanzas360_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

const baseURL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:3000/api/v1';

export const api: AxiosInstance = axios.create({ baseURL });

// Inyecta el JWT en cada petición (el userId nunca viaja en el cuerpo: aislamiento server-side).
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Extrae el mensaje de la envoltura de error uniforme { error: { code, message } }.
export function apiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: { message?: string; code?: string } }
      | undefined;
    return data?.error?.message ?? error.message;
  }
  return 'Error inesperado';
}
