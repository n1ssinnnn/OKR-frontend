import useSWR, { useSWRConfig } from 'swr';
import { fetcher, request } from './fetcher';

const userPath = id => `/api/v1/user/${encodeURIComponent(id)}`;
export function useUsers(paging = { page: 1, perPage: 10 }, enabled = true) {
  const result = useSWR(enabled ? ['/api/v1/user/', paging] : null, fetcher);
  return { users: result.data?.data ?? [], pagination: result.data, isLoading: result.isLoading, error: result.error, refresh: result.mutate };
}
export function useUser(id) {
  const result = useSWR(id ? userPath(id) : null, fetcher);
  return { user: result.data, isLoading: result.isLoading, error: result.error, refresh: result.mutate };
}
export function useUserActions() {
  const { mutate } = useSWRConfig();
  const refreshLists = () => mutate(key => Array.isArray(key) && key[0] === '/api/v1/user/');
  async function create(body) {
    const result = await request('/api/v1/user/', { method: 'POST', body });
    await refreshLists();
    return result;
  }
  async function update(id, body) {
    const result = await request(userPath(id), { method: 'PUT', body });
    await Promise.all([mutate(userPath(id)), refreshLists()]);
    return result;
  }
  async function importExcel(file) {
    const body = new FormData();
    body.set('file', file);
    const result = await request('/api/v1/user/import', { method: 'POST', body });
    await refreshLists();
    return result;
  }
  return { create, update, importExcel };
}
