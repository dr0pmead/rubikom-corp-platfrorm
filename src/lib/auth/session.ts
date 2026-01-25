import { cookies } from 'next/headers';
import { AuthTokens } from './types';

export async function getSessionTokens(): Promise<AuthTokens> {
  const store = await cookies();
  return {
    accessToken:
      store.get('access_token')?.value ||
      store.get('accessToken')?.value ||
      '',
    refreshToken:
      store.get('refresh_token')?.value ||
      store.get('refreshToken')?.value ||
      '',
  };
}

export async function clearSession() {
  const store = await cookies();
  store.delete('accessToken');
  store.delete('refreshToken');
  store.delete('access_token');
  store.delete('refresh_token');
  // Also clear any other related cookies if needed
}
