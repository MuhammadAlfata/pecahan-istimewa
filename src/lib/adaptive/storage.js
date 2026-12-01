// Penyimpanan lokal cepat (localStorage) + sinkronisasi profil perkalian adaptif
import { updateFactProfile } from './engine';

const STORAGE_PREFIX = 'math_master_adaptive_mul_v1_';

function getKey(userId) {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

export function loadLocalMultiplicationProfiles(userId) {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getKey(userId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalMultiplicationProfiles(userId, profilesMap) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getKey(userId), JSON.stringify(profilesMap));
  } catch {
    // Abaikan jika penyimpanan penuh
  }
}

export function recordLocalAdaptiveAttempt(userId, attempt) {
  const map = loadLocalMultiplicationProfiles(userId);
  const lo = Math.min(Number(attempt.a), Number(attempt.b));
  const hi = Math.max(Number(attempt.a), Number(attempt.b));
  const canonicalId = `${lo}x${hi}`;
  const updated = updateFactProfile(map[canonicalId], attempt);
  map[canonicalId] = updated;
  saveLocalMultiplicationProfiles(userId, map);
  return { profilesMap: map, updatedFact: updated };
}
