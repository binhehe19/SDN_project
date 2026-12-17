const API_BASE = '';

async function request(path, options = {}) {
  const { headers, body, ...rest } = options;
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    ...rest,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || 'Có lỗi xảy ra khi kết nối máy chủ.');
    err.status = response.status;
    err.errors = Array.isArray(data.errors) ? data.errors : [];
    throw err;
  }

  return data;
}

export function fetchExamHome(signal) {
  return request('/api/exams', { signal });
}

export function startRandomExam(signal) {
  return request('/api/exams/random', { signal });
}

export function startFixedExam(examId, signal) {
  return request(`/api/exams/${encodeURIComponent(examId)}/take`, { signal });
}

export function submitExamAttempt({ examToken, answers }) {
  return request('/api/exams/submit', {
    method: 'POST',
    body: { examToken, answers },
  });
}

export function fetchExamResult(resultId, signal) {
  return request(`/api/exams/results/${encodeURIComponent(resultId)}`, { signal });
}

export function fetchExamHistory({ page = 1, status = '' } = {}, signal) {
  const params = new URLSearchParams();
  if (page > 1) params.set('page', String(page));
  if (status) params.set('status', status);
  const qs = params.toString();
  return request(`/api/exams/history${qs ? `?${qs}` : ''}`, { signal });
}

export function fetchWrongQuestions(category = '', signal) {
  const params = new URLSearchParams();
  if (category) params.set('category', category);
  const qs = params.toString();
  return request(`/api/exams/wrong-questions${qs ? `?${qs}` : ''}`, { signal });
}

export function fetchAdminExams({ q = '', status = '' } = {}, signal) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (status) params.set('status', status);
  const qs = params.toString();
  return request(`/api/admin/exams${qs ? `?${qs}` : ''}`, { signal });
}

export function fetchAdminExamBank(signal) {
  return request('/api/admin/exams/bank', { signal });
}

export function fetchAdminExamDetail(examId, signal) {
  return request(`/api/admin/exams/${encodeURIComponent(examId)}`, { signal });
}

export function createAdminExam(payload) {
  return request('/api/admin/exams', {
    method: 'POST',
    body: payload,
  });
}

export function updateAdminExam(examId, payload) {
  return request(`/api/admin/exams/${encodeURIComponent(examId)}`, {
    method: 'PUT',
    body: payload,
  });
}

export function toggleAdminExam(examId) {
  return request(`/api/admin/exams/${encodeURIComponent(examId)}/toggle`, {
    method: 'PATCH',
  });
}

export function deleteAdminExam(examId) {
  return request(`/api/admin/exams/${encodeURIComponent(examId)}`, {
    method: 'DELETE',
  });
}

export function fetchAdminResults({ user = '', exam = '', date = '', status = '', page = 1 } = {}, signal) {
  const params = new URLSearchParams();
  if (user) params.set('user', user);
  if (exam) params.set('exam', exam);
  if (date) params.set('date', date);
  if (status) params.set('status', status);
  if (page > 1) params.set('page', String(page));
  const qs = params.toString();
  return request(`/api/admin/results${qs ? `?${qs}` : ''}`, { signal });
}
