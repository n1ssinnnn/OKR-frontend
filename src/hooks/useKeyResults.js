import useSWR, { useSWRConfig } from 'swr';
import { fetcher, request } from './fetcher';
import { objectiveKeys } from './useObjectives';

const krPath = id => `/api/v1/key-result/${encodeURIComponent(id)}`;
export function useKeyResult(id) {
  const result = useSWR(id ? krPath(id) : null, fetcher);
  return { keyResult: result.data, isLoading: result.isLoading, error: result.error, refresh: result.mutate };
}
export function useCheckIns(id, paging = { page: 1, perPage: 10 }) {
  const result = useSWR(id ? [`${krPath(id)}/check-in`, paging] : null, fetcher);
  return { checkIns: result.data?.data ?? [], pagination: result.data, isLoading: result.isLoading, error: result.error, refresh: result.mutate };
}
export function useKeyResultActions() {
  const { mutate } = useSWRConfig();
  const refreshObjective = async objectiveId => {
    await Promise.all([
      mutate(objectiveKeys.detail(objectiveId)),
      mutate(key => Array.isArray(key) && key[0] === '/api/v1/objective/'),
    ]);
  };
  async function create(body) {
    const result = await request('/api/v1/key-result/', { method: 'POST', body });
    await refreshObjective(body.objectiveId);
    return result;
  }
  async function update(id, objectiveId, body) {
    const result = await request(krPath(id), { method: 'PUT', body });
    await Promise.all([mutate(krPath(id)), refreshObjective(objectiveId)]);
    return result;
  }
  async function checkIn(id, objectiveId, body) {
    const result = await request(`${krPath(id)}/check-in`, { method: 'POST', body });
    await Promise.all([
      mutate(krPath(id)),
      mutate(key => Array.isArray(key) && key[0] === `${krPath(id)}/check-in`),
      refreshObjective(objectiveId),
    ]);
    return result;
  }
  return { create, update, checkIn };
}
