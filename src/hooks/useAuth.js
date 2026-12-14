import useSWR, { useSWRConfig } from 'swr';
import { fetcher, request } from './fetcher';

export function useAuth() {
  const { mutate, cache } = useSWRConfig();
  const session = useSWR('/api/auth/get-session', fetcher, { shouldRetryOnError: false });

  async function signIn(email, password) {
    await request('/api/v1/auth/sign-in', { method: 'POST', body: { email, password } });
    return mutate('/api/auth/get-session');
  }

  async function signOut() {
    await request('/api/v1/auth/sign-out', { method: 'POST' });
    for (const key of cache.keys()) cache.delete(key);
    await mutate('/api/auth/get-session', null, { revalidate: false });
  }

  return { user: session.data?.user ?? null, isLoading: session.isLoading, error: session.error, signIn, signOut };
}
