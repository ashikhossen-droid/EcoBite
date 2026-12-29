import { AuthResponse, LoginPayload, RegisterPayload, User } from '../types';
import { apiClient, setStoredToken } from './api';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export const isMockMode = (): boolean => USE_MOCK;

export function resetDemoData(): void {
  if (!USE_MOCK) return;
  mockApi.reset();
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  const result = USE_MOCK
    ? await mockApi.register(payload)
    : (await apiClient.post<AuthResponse>('/auth/register', payload)).data;
  setStoredToken(result.token);
  return result;
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  const result = USE_MOCK
    ? await mockApi.login(payload)
    : (await apiClient.post<AuthResponse>('/auth/login', payload)).data;
  setStoredToken(result.token);
  return result;
}

export async function fetchCurrentUser(): Promise<User> {
  if (USE_MOCK) {
    return mockApi.getMe();
  }
  const { data } = await apiClient.get<User>('/auth/me');
  return data;
}

export function logoutUser(): void {
  setStoredToken(null);
}
