import useSWR, { useSWRConfig } from 'swr';
import { fetcher, request } from './fetcher';

export const objectiveKeys = {
  list: filters => ['/api/v1/objective/', filters],
  detail: id => `/api/v1/objective/${encodeURIComponent(id)}`,
};

export function useObjectives(filters, enabled = true) {
  const result = useSWR(enabled ? objectiveKeys.list(filters) : null, fetcher);
  return { objectives: result.data?.data ?? [], pagination: result.data, isLoading: result.isLoading, error: result.error, refresh: result.mutate };
}

export function useObjective(id) {
  const result = useSWR(id ? objectiveKeys.detail(id) : null, fetcher);
  return { objective: result.data, isLoading: result.isLoading, error: result.error, refresh: result.mutate };
}

export function useObjectiveActions() {
  const { mutate } = useSWRConfig();
  const refreshLists = () => mutate(key => Array.isArray(key) && key[0] === '/api/v1/objective/');
  async function create(body) {
    const objective = await request('/api/v1/objective/', { method: 'POST', body });
    await refreshLists();
    return objective;
  }
  async function update(id, body) {
    const objective = await request(objectiveKeys.detail(id), { method: 'PUT', body });
    await Promise.all([mutate(objectiveKeys.detail(id)), refreshLists()]);
    return objective;
  }
  async function changeStatus(id, status) {
    const objective = await request(`${objectiveKeys.detail(id)}/status`, { method: 'PATCH', body: { status } });
    await Promise.all([mutate(objectiveKeys.detail(id)), refreshLists()]);
    return objective;
  }
  async function remove(id) {
    const result = await request(objectiveKeys.detail(id), { method: 'DELETE' });
    await Promise.all([mutate(objectiveKeys.detail(id), undefined, { revalidate: false }), refreshLists()]);
    return result;
  }
  return { create, update, changeStatus, remove };
}
