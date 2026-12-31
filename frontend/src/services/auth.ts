import { AuthResponse, LoginPayload, RegisterPayload, User } from '../types';
import { ApiEnvelope, apiClient, setStoredToken, unwrapApi } from './api';
import { BackendUser, mapBackendUser, toBackendAreaName, toBackendRole } from './backendAdapter';
import { mockApi } from './mockApi';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

export const isMockMode = (): boolean => USE_MOCK;

export function resetDemoData(): void {
  if (!USE_MOCK) return;
  mockApi.reset();
}

export async function registerUser(payload: RegisterPayload): Promise<AuthResponse> {
  if (USE_MOCK) {
    const result = await mockApi.register(payload);
    setStoredToken(result.token);
    return result;
  }

  const body = {
    name: payload.name.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    password: payload.password,
    role: toBackendRole(payload.role),
    area: toBackendAreaName(payload.area),
    ...(payload.role !== 'CUSTOMER'
      ? {
          orgName: (payload.orgName || payload.name).trim(),
          address: (payload.address || payload.area).trim(),
        }
      : {}),
    ...(payload.role === 'NGO'
      ? { registrationNo: (payload.registrationNo || 'NGO-PENDING').trim() }
      : {}),
  };

  const res = await apiClient.post<ApiEnvelope<{ token: string; user: BackendUser }>>(
    '/auth/register',
    body
  );
  const raw = unwrapApi(res.data);
  const result: AuthResponse = { token: raw.token, user: mapBackendUser(raw.user) };
  setStoredToken(result.token);
  return result;
}

export async function loginUser(payload: LoginPayload): Promise<AuthResponse> {
  if (USE_MOCK) {
    const result = await mockApi.login(payload);
    setStoredToken(result.token);
    return result;
  }

  const res = await apiClient.post<ApiEnvelope<{ token: string; user: BackendUser }>>(
    '/auth/login',
    payload
  );
  const raw = unwrapApi(res.data);
  const result: AuthResponse = { token: raw.token, user: mapBackendUser(raw.user) };
  setStoredToken(result.token);
  return result;
}

export async function fetchCurrentUser(): Promise<User> {
  if (USE_MOCK) {
    return mockApi.getMe();
  }
  const res = await apiClient.get<ApiEnvelope<BackendUser>>('/auth/me');
  return mapBackendUser(unwrapApi(res.data));
}

export async function verifyEmailOtp(code: string): Promise<{ verified: boolean }> {
  if (USE_MOCK) {
    return { verified: true };
  }
  const res = await apiClient.post<ApiEnvelope<{ verified: boolean }>>('/auth/verify-email', {
    code: code.trim(),
  });
  return unwrapApi(res.data);
}

export async function resendEmailOtp(): Promise<{ sent?: boolean; verified?: boolean }> {
  if (USE_MOCK) {
    return { sent: true };
  }
  const res = await apiClient.post<ApiEnvelope<{ sent?: boolean; verified?: boolean }>>(
    '/auth/resend-otp'
  );
  return unwrapApi(res.data);
}

export function logoutUser(): void {
  setStoredToken(null);
}
