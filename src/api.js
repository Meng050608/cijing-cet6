import { handleBrowserApi, resetBrowserDemoStore } from './localEngine.js';

export function isBrowserStandaloneMode() {
  if (import.meta.env?.VITE_RUNTIME_MODE === 'browser') return true;
  if (typeof window !== 'undefined' && window.location?.protocol === 'file:') return true;
  return false;
}

export function resetBrowserDemoData() {
  return resetBrowserDemoStore();
}

export async function apiRequest(path, options = {}) {
  if (isBrowserStandaloneMode()) {
    return handleBrowserApi(path, options);
  }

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

export function fetchWords({ search = '', topic = '', status = '', pos = '', cefr = '', limit, offset } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (topic && topic !== '全部') params.set('topic', topic);
  if (status && status !== 'all') params.set('status', status);
  if (pos && pos !== 'all') params.set('pos', pos);
  if (cefr && cefr !== 'all') params.set('cefr', cefr);
  if (limit !== undefined) params.set('limit', String(limit));
  if (offset !== undefined) params.set('offset', String(offset));
  const qs = params.toString();
  return apiRequest(`/api/words${qs ? `?${qs}` : ''}`);
}

export function fetchWordDetail(wordId) {
  return apiRequest(`/api/words/${wordId}`);
}

export function fetchStudyQueue({ limit, topic = '', mode = 'mixed' } = {}) {
  const params = new URLSearchParams();
  if (limit) params.set('limit', String(limit));
  if (topic && topic !== '全部') params.set('topic', topic);
  if (mode) params.set('mode', mode);
  const qs = params.toString();
  return apiRequest(`/api/words/queue${qs ? `?${qs}` : ''}`);
}

export function lookupDictionaryWords(query = '') {
  const params = new URLSearchParams();
  if (String(query || '').trim()) params.set('q', String(query).trim());
  const qs = params.toString();
  return apiRequest(`/api/words/lookup${qs ? `?${qs}` : ''}`);
}

export function addWordToStudyPlan(payload = {}) {
  return apiRequest('/api/words/plan', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function removeWordFromStudyPlan(wordId, { removeCustom = true } = {}) {
  const qs = removeCustom ? '' : '?removeCustom=false';
  return apiRequest(`/api/words/${wordId}/plan${qs}`, {
    method: 'DELETE',
  });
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

export function fetchSettings() {
  return apiRequest('/api/settings');
}

export function fetchPracticeCandidates({ count = 5, source = 'studied', topic = '' } = {}) {
  const params = new URLSearchParams();
  if (count) params.set('count', String(count));
  if (source) params.set('source', source);
  if (topic && topic !== '全部') params.set('topic', topic);
  const qs = params.toString();
  return apiRequest(`/api/practice/candidates${qs ? `?${qs}` : ''}`);
}

export function submitPracticeQuiz({ mode = 'choice', topic = '', answers = [] } = {}) {
  return apiRequest('/api/practice/quiz', {
    method: 'POST',
    body: JSON.stringify({ mode, topic, answers }),
  });
}

export function generatePracticePassage({ wordIds = [], theme = 'auto', engine } = {}) {
  return apiRequest('/api/practice/passage', {
    method: 'POST',
    body: JSON.stringify({ wordIds, theme, ...(engine ? { engine } : {}) }),
  });
}

export function fetchStudySessions({ type = 'all', limit = 20 } = {}) {
  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (limit) params.set('limit', String(limit));
  const qs = params.toString();
  return apiRequest(`/api/sessions${qs ? `?${qs}` : ''}`);
}

export function fetchMistakes({ scope = 'active', sort = 'mistakes', topic = '', search = '' } = {}) {
  const params = new URLSearchParams();
  if (scope) params.set('scope', scope);
  if (sort) params.set('sort', sort);
  if (topic && topic !== '全部') params.set('topic', topic);
  if (search.trim()) params.set('search', search.trim());
  const qs = params.toString();
  return apiRequest(`/api/mistakes${qs ? `?${qs}` : ''}`);
}

export function fetchMistakeCoach(wordId, { engine } = {}) {
  return apiRequest(`/api/mistakes/${wordId}/coach`, {
    method: 'POST',
    body: JSON.stringify(engine ? { engine } : {}),
  });
}

export function submitMistakeRetry({ results = [], topic = '错词易混辨析重练' } = {}) {
  return apiRequest('/api/mistakes/retry', {
    method: 'POST',
    body: JSON.stringify({ results, topic }),
  });
}

export function fetchDashboardStats() {
  return apiRequest('/api/stats/dashboard');
}
