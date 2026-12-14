import useSWR, { useSWRConfig } from 'swr';
import { fetcher, request } from './fetcher';

const commentPath = id => `/api/v1/objective/${encodeURIComponent(id)}/comment`;
export function useComments(objectiveId, paging = { page: 1, perPage: 10 }) {
  const result = useSWR(objectiveId ? [commentPath(objectiveId), paging] : null, fetcher);
  return { comments: result.data?.data ?? [], pagination: result.data, isLoading: result.isLoading, error: result.error, refresh: result.mutate };
}
export function useCommentActions() {
  const { mutate } = useSWRConfig();
  const refresh = id => mutate(key => Array.isArray(key) && key[0] === commentPath(id));
  async function create(objectiveId, body) {
    const result = await request(commentPath(objectiveId), { method: 'POST', body: { body } });
    await refresh(objectiveId);
    return result;
  }
  async function resolve(objectiveId, commentId) {
    const result = await request(`${commentPath(objectiveId)}/${encodeURIComponent(commentId)}/resolve`, { method: 'PATCH' });
    await refresh(objectiveId);
    return result;
  }
  return { create, resolve };
}
