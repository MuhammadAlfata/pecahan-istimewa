const API_URL = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error('Respon server tidak dapat dibaca.');
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.error || 'Permintaan gagal diproses oleh server.');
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

export function saveSession({ userId, quizType, totalScore, totalTime, questionsDetail }) {
  return request('/session', {
    method: 'POST',
    body: JSON.stringify({ userId, quizType, totalScore, totalTime, questionsDetail }),
  });
}

export function fetchUserAnalytics(userId) {
  return request(`/analytics/${encodeURIComponent(userId)}`);
}

export function fetchLeaderboard() {
  return request('/leaderboard');
}

export function fetchAdminAllData(pin) {
  return request(`/admin/all-data?pin=${encodeURIComponent(pin)}`);
}

export function resetAdminDatabase(pin) {
  return request(`/admin/reset?pin=${encodeURIComponent(pin)}`, {
    method: 'DELETE',
  });
}
