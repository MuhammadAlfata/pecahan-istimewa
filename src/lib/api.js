const API_URL = '/api';

async function request(path, options = {}) {
  const { headers, ...requestOptions } = options;
  const response = await fetch(`${API_URL}${path}`, {
    ...requestOptions,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Math-Master': '1', ...headers },
  });

  let data;
  try {
    data = await response.json();
  } catch {
    const message = response.ok || response.status === 404
      ? 'Endpoint API tidak tersedia pada konfigurasi aplikasi ini.'
      : `Server API mengalami gangguan (HTTP ${response.status}).`;
    const error = new Error(message);
    error.status = response.ok ? 502 : response.status;
    throw error;
  }

  if (!response.ok || !data || typeof data !== 'object' || data.success === false) {
    const error = new Error(data?.error || 'Permintaan gagal diproses oleh server.');
    error.status = response.ok ? 502 : response.status;
    throw error;
  }

  return data;
}

export function registerUser({ nama, username, password }) {
  return request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      nama: String(nama || '').trim(),
      username: String(username || '').trim().toLowerCase().replace(/\s+/g, ''),
      password,
    }),
  });
}

export function loginUser({ username, password }) {
  return request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      username: String(username || '').trim().toLowerCase().replace(/\s+/g, ''),
      password,
    }),
  });
}

export function saveSession({ quizType, totalScore, totalTime, questionsDetail }) {
  return request('/session', {
    method: 'POST',
    body: JSON.stringify({ quizType, totalScore, totalTime, questionsDetail }),
  });
}

export function fetchUserAnalytics(userId) {
  return request(`/analytics/${encodeURIComponent(userId)}`);
}

const send = (path, body, method = 'POST') => request(path, { method, body: JSON.stringify(body) });

export const fetchAuthUser = () => request('/auth/me');
export const logoutUser = () => send('/auth/logout', {});
export const updateRankedProfile = (profile) => send('/auth/profile', profile, 'PATCH');
export const fetchAdminAllData = () => request('/admin/all-data');

export const fetchLeaderboard = (filters) => request(`/leaderboard?${new URLSearchParams(filters)}`);
export const fetchRankedChallenges = () => request('/ranked/challenges');
const challengePath = (id) => `/ranked/challenges/${encodeURIComponent(id)}`;
const attemptPath = (id) => `/ranked/attempts/${encodeURIComponent(id)}`;
export const fetchRankedChallenge = (id) => request(challengePath(id));
export const startRanked = (id, key) => send(`${challengePath(id)}/start`, { key });
export const fetchRankedAttempt = (id) => request(attemptPath(id));
export const submitRankedAnswer = (id, questionId, answer) => send(`${attemptPath(id)}/answer`, { questionId, answer });
export const finishRanked = (id) => send(`${attemptPath(id)}/finish`, {});
export const fetchRankedAdmin = (attemptId = '') => request(`/admin/ranked?attemptId=${encodeURIComponent(attemptId)}`);
export const createRankedChallenge = (data) => send('/admin/ranked/challenges', data);
export const changeRankedChallenge = (id, data) => send(`/admin/ranked/challenges/${encodeURIComponent(id)}`, data, 'PATCH');
export const voidRankedChallenge = (id, reason) => send(`/admin/ranked/challenges/${encodeURIComponent(id)}/void`, { reason });
export const reviewRankedAttempt = (id, data) => send(`/admin/ranked/attempts/${encodeURIComponent(id)}/decision`, data);

// Online Duel Room API
export const createDuelRoom = (data) => send('/duel/create', data);
export const joinDuelRoom = (data) => send('/duel/join', data);
export const fetchDuelRoom = (code) => request(`/duel/${encodeURIComponent(code)}`);
export const closeDuelRoom = (code) => send(`/duel/${encodeURIComponent(code)}/close`, {});
export const fetchDuelHistory = () => request('/duel/history');
export const submitDuelAnswer = (code, data) => send(`/duel/${encodeURIComponent(code)}/answer`, data);

// Adaptive Multiplication Learning API
export const fetchAdaptiveMultiplication = (userId) =>
  request(`/adaptive/multiplication/${encodeURIComponent(userId)}`);
export const recordAdaptiveMultiplicationAttempt = (data) =>
  send('/adaptive/multiplication/attempt', data);
