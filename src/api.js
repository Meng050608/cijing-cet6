export async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`接口返回格式异常（HTTP ${response.status}）`);
  }

  if (!response.ok || !payload?.ok) {
    throw new Error(payload?.error?.message || `请求失败（HTTP ${response.status}）`);
  }

  return payload.data;
}

export function fetchHealth() {
  return apiRequest('/api/health');
}

export function fetchStatsSummary() {
  return apiRequest('/api/stats/summary');
}

export function fetchWords({ search = '', topic = '', status = '' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (topic && topic !== '全部') params.set('topic', topic);
  if (status && status !== 'all') params.set('status', status);
  const qs = params.toString();
  return apiRequest(`/api/words${qs ? `?${qs}` : ''}`);
}

export function fetchStudyQueue({ limit, topic = '', mode = 'mixed' } = {}) {
  const params = new URLSearchParams();
  if (limit) params.set('limit', String(limit));
  if (topic && topic !== '全部') params.set('topic', topic);
  if (mode) params.set('mode', mode);
  const qs = params.toString();
  return apiRequest(`/api/words/queue${qs ? `?${qs}` : ''}`);
}

export function submitWordReview(wordId, rating) {
  return apiRequest(`/api/words/${wordId}/review`, {
    method: 'POST',
    body: JSON.stringify({ rating }),
  });
}

export function restoreWordReview(wordId, snapshot) {
  return apiRequest(`/api/words/${wordId}/restore`, {
    method: 'POST',
    body: JSON.stringify({ snapshot }),
  });
}

export function updateSettings(patch) {
  return apiRequest('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}
