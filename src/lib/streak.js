import { readDailyStudyMap } from './studyTime';

const DAILY_QUESTION_TARGET = 15;
const DAILY_STUDY_MS_TARGET = 5 * 60 * 1000; // 5 menit

function toLocalDateKey(dateInput) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getPastDateKey(daysAgo) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return toLocalDateKey(d);
}

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

export function computeStreakStats(sessions = [], userId = null) {
  const studyMap = readDailyStudyMap(userId);
  const questionsByDay = {};
  const sessionsByDay = {};

  (sessions || []).forEach((s) => {
    const key = toLocalDateKey(s.createdAt);
    if (!key) return;
    const qCount = Array.isArray(s.questionsDetail) ? s.questionsDetail.length : 0;
    questionsByDay[key] = (questionsByDay[key] || 0) + qCount;
    sessionsByDay[key] = (sessionsByDay[key] || 0) + 1;
  });

  const allKeys = new Set([
    ...Object.keys(questionsByDay),
    ...Object.keys(sessionsByDay),
    ...Object.keys(studyMap),
  ]);

  const activeDaySet = new Set();
  allKeys.forEach((key) => {
    const qCount = questionsByDay[key] || 0;
    const sCount = sessionsByDay[key] || 0;
    const studyMs = Number(studyMap[key]) || 0;
    // Hari dihitung aktif jika menyelesaikan minimal 1 sesi, 10 soal, atau 2 menit belajar
    if (sCount >= 1 || qCount >= 10 || studyMs >= 120000) {
      activeDaySet.add(key);
    }
  });

  const todayKey = getPastDateKey(0);
  const yesterdayKey = getPastDateKey(1);

  // Hitung streak aktif saat ini
  let currentStreak = 0;
  let cursorOffset = activeDaySet.has(todayKey) ? 0 : activeDaySet.has(yesterdayKey) ? 1 : -1;
  if (cursorOffset >= 0) {
    while (activeDaySet.has(getPastDateKey(cursorOffset))) {
      currentStreak += 1;
      cursorOffset += 1;
    }
  }

  // Hitung streak terpanjang sepanjang riwayat
  const sortedActive = Array.from(activeDaySet).sort();
  let longestStreak = 0;
  let running = 0;
  for (let i = 0; i < sortedActive.length; i++) {
    if (i === 0) {
      running = 1;
    } else {
      const prev = new Date(`${sortedActive[i - 1]}T12:00:00`).getTime();
      const curr = new Date(`${sortedActive[i]}T12:00:00`).getTime();
      const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      running = diffDays === 1 ? running + 1 : 1;
    }
    if (running > longestStreak) longestStreak = running;
  }

  // Progres hari ini
  const todayQuestions = questionsByDay[todayKey] || 0;
  const todayStudyMs = Number(studyMap[todayKey]) || 0;
  const questionPct = Math.min(100, Math.round((todayQuestions / DAILY_QUESTION_TARGET) * 100));
  const timePct = Math.min(100, Math.round((todayStudyMs / DAILY_STUDY_MS_TARGET) * 100));
  const todayProgressPct = Math.max(questionPct, timePct);
  const todayDone = todayQuestions >= DAILY_QUESTION_TARGET || todayStudyMs >= DAILY_STUDY_MS_TARGET;

  // 7 hari terakhir (dari 6 hari lalu sampai hari ini)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    last7Days.push({
      key,
      label: DAY_LABELS[d.getDay()],
      active: activeDaySet.has(key),
      isToday: i === 0,
      questions: questionsByDay[key] || 0,
    });
  }

  return {
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    todayQuestions,
    todayStudyMin: Math.floor(todayStudyMs / 60000),
    dailyQuestionTarget: DAILY_QUESTION_TARGET,
    dailyMinTarget: 5,
    todayProgressPct,
    todayDone,
    last7Days,
  };
}
