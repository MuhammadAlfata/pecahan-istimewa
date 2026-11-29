// Pelacak durasi belajar aktif di aplikasi (tersimpan per tanggal & per akun di localStorage)

const STORAGE_PREFIX = 'math_master_study_time_v1_';

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getStorageKey(userId) {
  return `${STORAGE_PREFIX}${userId || 'guest'}`;
}

export function readDailyStudyMap(userId) {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getStorageKey(userId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function addActiveStudyMs(userId, deltaMs) {
  if (typeof window === 'undefined' || !deltaMs || deltaMs <= 0) return;
  try {
    const key = getStorageKey(userId);
    const map = readDailyStudyMap(userId);
    const today = getTodayKey();
    map[today] = (Number(map[today]) || 0) + Math.round(deltaMs);
    window.localStorage.setItem(key, JSON.stringify(map));
  } catch {
    // Abaikan jika penyimpanan browser penuh / mode privat ketat
  }
}

export function getAppStudyDurationMs(userId, timeFilter = 'all') {
  const map = readDailyStudyMap(userId);
  const now = Date.now();
  let totalMs = 0;

  Object.entries(map).forEach(([dateKey, ms]) => {
    const val = Number(ms) || 0;
    if (val <= 0) return;
    if (timeFilter === 'all') {
      totalMs += val;
      return;
    }
    const ts = new Date(`${dateKey}T12:00:00`).getTime();
    if (Number.isNaN(ts)) return;
    const diffDays = Math.ceil(Math.abs(now - ts) / (1000 * 60 * 60 * 24));
    if (timeFilter === 'week' && diffDays <= 7) totalMs += val;
    else if (timeFilter === 'month' && diffDays <= 30) totalMs += val;
    else if (timeFilter === 'year' && diffDays <= 365) totalMs += val;
  });

  return totalMs;
}

export function formatStudyDuration(ms) {
  const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  if (totalSec < 60) return `${totalSec} dtk`;
  const totalMin = Math.floor(totalSec / 60);
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours} jam ${mins} mnt` : `${hours} jam`;
  }
  return `${mins} mnt`;
}
