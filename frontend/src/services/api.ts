import axios, { AxiosError } from 'axios';
import { ApiErrorBody } from '../types';

const TOKEN_STORAGE_KEY = 'ecobite_auth_token';

let memoryToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;
let serverOffsetMs = 0;

export interface ApiEnvelope<T> {
  data: T;
  meta?: {
    serverTime?: string;
    page?: number;
    limit?: number;
    total?: number;
  };
}

interface BackendErrorPayload {
  message?: string;
  errors?: Record<string, string>;
  error?: {
    code?: string;
    message?: string;
    fields?: Record<string, string | string[]>;
  };
}

export class ApiServiceError extends Error {
  status: number;
  errors?: Record<string, string>;

  constructor(status: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.name = 'ApiServiceError';
    this.status = status;
    this.errors = errors;
  }
}

export function getServerNowMs(): number {
  return Date.now() + serverOffsetMs;
}

export function syncServerTime(serverTime?: string): void {
  if (!serverTime) return;
  const parsed = new Date(serverTime).getTime();
  if (!Number.isNaN(parsed)) {
    serverOffsetMs = parsed - Date.now();
  }
}

export function unwrapApi<T>(payload: T | ApiEnvelope<T>): T {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    const env = payload;
    syncServerTime(env.meta?.serverTime);
    return env.data;
  }
  return payload;
}

export function getStoredToken(): string | null {
  try {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Fallback to in-memory token when storage is blocked
  }
  return memoryToken;
}

export function setStoredToken(token: string | null): void {
  memoryToken = token;
  try {
    if (typeof window !== 'undefined') {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function registerUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15_000,
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function normalizeFieldErrors(
  rawFields?: Record<string, string | string[]>
): Record<string, string> | undefined {
  if (!rawFields) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawFields)) {
    out[k] = Array.isArray(v) ? (v[0] ?? '') : v;
  }
  return out;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<BackendErrorPayload & ApiErrorBody>) => {
    if (!error.response) {
      return Promise.reject(
        new ApiServiceError(0, 'Unable to reach the server. Please check your connection.')
      );
    }

    const { status, data } = error.response;
    const message =
      data.error?.message || data.message || getDefaultMessageForStatus(status);
    const fields = data.errors ?? normalizeFieldErrors(data.error?.fields);

    if (status === 401) {
      setStoredToken(null);
      unauthorizedHandler?.();
    }

    return Promise.reject(new ApiServiceError(status, message, fields));
  }
);

function getDefaultMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return 'Invalid request. Please check your inputs.';
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'The requested resource was not found.';
    case 409:
      return 'Stock or price changed. Please review and try again.';
    default:
      return 'Something went wrong. Please try again.';
  }
}
