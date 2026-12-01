import { ADAPTIVE_CONFIG } from './config.js';

// ============================================================================
// 1. QUESTION GENERATION ENGINE (Canonical Facts & Orientations)
// ============================================================================

export function getCanonicalFactId(a, b) {
  const lo = Math.min(Number(a), Number(b));
  const hi = Math.max(Number(a), Number(b));
  return `${lo}x${hi}`;
}

export function getAllCanonicalFacts(min = 1, max = 12) {
  const facts = [];
  for (let a = min; a <= max; a++) {
    for (let b = a; b <= max; b++) {
      facts.push({ canonicalId: `${a}x${b}`, a, b });
    }
  }
  return facts;
}

export function createEmptyFactProfile(a, b) {
  const lo = Math.min(Number(a), Number(b));
  const hi = Math.max(Number(a), Number(b));
  return {
    canonicalId: `${lo}x${hi}`,
    a: lo,
    b: hi,
    totalAttempts: 0,
    correctAttempts: 0,
    incorrectAttempts: 0,
    recentHistory: [], // Array of boolean (isCorrect) max recentWindowSize
    correctTimesMs: [], // Array of correct unassisted response times (max 15)
    recentAccuracy: 0, // 0-100
    avgCorrectTimeMs: 0,
    medianCorrectTimeMs: 0,
    consecutiveCorrect: 0,
    consecutiveIncorrect: 0,
    masteryScore: 0, // 0-100
    masteryStatus: 'unpractised', // 'unpractised' | 'struggling' | 'learning' | 'mastered'
    firstPractisedAt: null,
    lastPractisedAt: null,
    nextReviewAt: null,
    reviewIntervalHours: ADAPTIVE_CONFIG.spacedIntervalsHours[0],
    successfulReviews: 0,
    sessionIds: [],
    orientations: {
      forward: { attempts: 0, correct: 0 }, // lo x hi
      reverse: { attempts: 0, correct: 0 }, // hi x lo
    },
  };
}

// ============================================================================
// 2. MASTERY ENGINE & 3. SPACED REPETITION ENGINE
// ============================================================================

function computeMedian(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

function computeFluencyScore(medianMs) {
  if (!medianMs || medianMs <= 0) return 0;
  const { fast, slow } = ADAPTIVE_CONFIG.fluencyMs;
  if (medianMs <= fast) return 100;
  if (medianMs >= slow) return 10;
  const ratio = (slow - medianMs) / (slow - fast);
  return Math.round(10 + ratio * 90);
}

export function updateFactProfile(existingProfile, attempt) {
  const { a, b, isCorrect, responseTimeMs, assisted = false, sessionId = 'default', timestamp } = attempt;
  const nowIso = timestamp || new Date().toISOString();
  const base = existingProfile ? { ...existingProfile } : createEmptyFactProfile(a, b);

  const lo = Math.min(Number(a), Number(b));
  const hi = Math.max(Number(a), Number(b));
  const isForward = Number(a) === lo && Number(b) === hi;

  const totalAttempts = (base.totalAttempts || 0) + 1;
  const correctAttempts = (base.correctAttempts || 0) + (isCorrect ? 1 : 0);
  const incorrectAttempts = (base.incorrectAttempts || 0) + (isCorrect ? 0 : 1);

  // Recent accuracy (rolling window + EWMA emphasis on latest)
  const prevHistory = Array.isArray(base.recentHistory) ? base.recentHistory : [];
  const recentHistory = [...prevHistory, Boolean(isCorrect)].slice(-ADAPTIVE_CONFIG.recentWindowSize);

  let ewma = recentHistory[0] ? 100 : 0;
  for (let i = 1; i < recentHistory.length; i++) {
    const val = recentHistory[i] ? 100 : 0;
    ewma = ADAPTIVE_CONFIG.ewmaAlpha * val + (1 - ADAPTIVE_CONFIG.ewmaAlpha) * ewma;
  }
  const windowAvg = (recentHistory.filter(Boolean).length / recentHistory.length) * 100;
  const recentAccuracy = Math.round(ewma * 0.5 + windowAvg * 0.5);

  // Fluency (hanya dari jawaban benar tanpa bantuan)
  const prevTimes = Array.isArray(base.correctTimesMs) ? base.correctTimesMs : [];
  const correctTimesMs =
    isCorrect && !assisted && responseTimeMs > 0
      ? [...prevTimes, Math.round(responseTimeMs)].slice(-15)
      : prevTimes;

  const avgCorrectTimeMs = correctTimesMs.length
    ? Math.round(correctTimesMs.reduce((s, t) => s + t, 0) / correctTimesMs.length)
    : 0;
  const medianCorrectTimeMs = computeMedian(correctTimesMs);
  const fluencyScore = computeFluencyScore(medianCorrectTimeMs);

  // Consistency (jawaban benar beruntun)
  const consecutiveCorrect = isCorrect ? (base.consecutiveCorrect || 0) + 1 : 0;
  const consecutiveIncorrect = isCorrect ? 0 : (base.consecutiveIncorrect || 0) + 1;
  const consistencyScore = Math.min(
    100,
    Math.round((consecutiveCorrect / ADAPTIVE_CONFIG.consistencyStreakTarget) * 100)
  );

  // Mastery Score Formula: (Recent Accuracy × 0.60) + (Fluency × 0.20) + (Consistency × 0.20)
  const { masteryWeights, statusThresholds, spacedIntervalsHours } = ADAPTIVE_CONFIG;
  const masteryScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(
        recentAccuracy * masteryWeights.recentAccuracy +
          fluencyScore * masteryWeights.fluency +
          consistencyScore * masteryWeights.consistency
      )
    )
  );

  const masteryStatus =
    masteryScore >= statusThresholds.mastered
      ? 'mastered'
      : masteryScore >= statusThresholds.learning
        ? 'learning'
        : 'struggling';

  // Spaced Repetition Scheduling
  const prevSuccessReviews = base.successfulReviews || 0;
  const successfulReviews = isCorrect ? prevSuccessReviews + 1 : Math.max(0, prevSuccessReviews - 1);
  const intervalIdx = isCorrect
    ? Math.min(spacedIntervalsHours.length - 1, successfulReviews)
    : 0;
  const reviewIntervalHours = spacedIntervalsHours[intervalIdx];
  const nextReviewAt = new Date(
    new Date(nowIso).getTime() + reviewIntervalHours * 3600 * 1000
  ).toISOString();

  // Orientation stats
  const prevOrient = base.orientations || {
    forward: { attempts: 0, correct: 0 },
    reverse: { attempts: 0, correct: 0 },
  };
  const orientations = {
    forward: {
      attempts: prevOrient.forward.attempts + (isForward ? 1 : 0),
      correct: prevOrient.forward.correct + (isForward && isCorrect ? 1 : 0),
    },
    reverse: {
      attempts: prevOrient.reverse.attempts + (!isForward ? 1 : 0),
      correct: prevOrient.reverse.correct + (!isForward && isCorrect ? 1 : 0),
    },
  };

  const sessionIds = Array.isArray(base.sessionIds) ? [...base.sessionIds] : [];
  if (sessionId && !sessionIds.includes(sessionId)) {
    sessionIds.push(sessionId);
  }

  return {
    ...base,
    canonicalId: `${lo}x${hi}`,
    a: lo,
    b: hi,
    totalAttempts,
    correctAttempts,
    incorrectAttempts,
    recentHistory,
    correctTimesMs,
    recentAccuracy,
    avgCorrectTimeMs,
    medianCorrectTimeMs,
    consecutiveCorrect,
    consecutiveIncorrect,
    masteryScore,
    masteryStatus,
    firstPractisedAt: base.firstPractisedAt || nowIso,
    lastPractisedAt: nowIso,
    nextReviewAt,
    reviewIntervalHours,
    successfulReviews,
    sessionIds: sessionIds.slice(-30),
    orientations,
  };
}

// ============================================================================
// 4. ADAPTIVE SELECTION ENGINE & 5. DIVERSITY ENGINE
// ============================================================================

export function selectNextAdaptiveQuestion(
  profilesMap = {},
  recentQueue = [],
  range = ADAPTIVE_CONFIG.defaultRange
) {
  const min = Math.max(1, range.min || 1);
  const max = Math.max(min, Math.min(20, range.max || 12));
  const allFacts = getAllCanonicalFacts(min, max);
  const now = Date.now();

  const cooldownIds = new Set(
    recentQueue.slice(-ADAPTIVE_CONFIG.diversity.minCooldownQuestions).map((q) => q.canonicalId)
  );
  const lastTwo = recentQueue.slice(-ADAPTIVE_CONFIG.diversity.maxSameOperandInRow);

  const scoredCandidates = allFacts.map((fact) => {
    const p = profilesMap[fact.canonicalId];
    let weight = 10;
    let reason = 'Fakta Baru';

    if (!p || p.totalAttempts === 0) {
      // Belum pernah dilatih -> prioritaskan untuk cakupan belajar
      weight = 28;
      reason = 'Fakta Baru';
    } else {
      const isDue = p.nextReviewAt && new Date(p.nextReviewAt).getTime() <= now;
      if (p.masteryStatus === 'struggling') {
        weight = 55 + (100 - p.masteryScore) * 0.5;
        reason = 'Perlu Diperkuat';
      } else if (isDue) {
        weight = 42 + (100 - p.masteryScore) * 0.3;
        reason = 'Jadwal Ulang';
      } else if (p.masteryStatus === 'learning') {
        weight = 24 + (100 - p.masteryScore) * 0.25;
        reason = 'Sedang Dilatih';
      } else {
        // Mastered -> tetap muncul sesekali untuk retensi jangka panjang
        weight = 6;
        reason = 'Cek Penguasaan';
      }
    }

    // Diversity penalty: hindari pengulangan fakta yang baru saja muncul
    if (cooldownIds.has(fact.canonicalId)) {
      weight *= 0.05;
    }

    // Hindari angka yang sama muncul >2 kali beruntun
    if (
      lastTwo.length >= 2 &&
      lastTwo.every((item) => item.a === fact.a || item.b === fact.a)
    ) {
      weight *= 0.4;
    }

    return { fact, profile: p || null, weight: Math.max(0.5, weight), reason };
  });

  // Weighted random selection
  const totalWeight = scoredCandidates.reduce((sum, c) => sum + c.weight, 0);
  let r = Math.random() * totalWeight;
  let picked = scoredCandidates[0];
  for (const c of scoredCandidates) {
    r -= c.weight;
    if (r <= 0) {
      picked = c;
      break;
    }
  }

  // Pilih orientasi (a x b vs b x a) yang lebih sedikit dilatih
  let displayA = picked.fact.a;
  let displayB = picked.fact.b;
  if (displayA !== displayB) {
    const fwd = picked.profile?.orientations?.forward?.attempts || 0;
    const rev = picked.profile?.orientations?.reverse?.attempts || 0;
    const useReverse = rev < fwd ? true : fwd < rev ? false : Math.random() > 0.5;
    if (useReverse) {
      displayA = picked.fact.b;
      displayB = picked.fact.a;
    }
  }

  return {
    text: `${displayA} × ${displayB} =`,
    answer: displayA * displayB,
    op: 'mul',
    numA: displayA,
    numB: displayB,
    canonicalId: picked.fact.canonicalId,
    placeValueLevel: Math.max(displayA, displayB) >= 10 ? 'puluhan' : 'satuan',
    hasCarryOrBorrow: Math.max(displayA, displayB) > 10,
    adaptiveReason: picked.reason,
    priorMastery: picked.profile?.masteryScore || 0,
  };
}

// ============================================================================
// 6. SCORING ENGINE (Fair Scoring Across Adaptive Difficulty)
// ============================================================================

export function calculateAdaptiveScore(isCorrect, responseTimeMs, priorMastery = 50) {
  const { baseCorrect, speedBonusFast, adaptiveDifficultyBonus, wrongPenalty } =
    ADAPTIVE_CONFIG.scoring;
  if (!isCorrect) return wrongPenalty;

  let points = baseCorrect;
  if (responseTimeMs > 0 && responseTimeMs <= ADAPTIVE_CONFIG.fluencyMs.fast) {
    points += speedBonusFast;
  }
  // Kompensasi adil: soal dengan mastery rendah (<60) memberi bonus kesulitan
  if (priorMastery < 60) {
    points += adaptiveDifficultyBonus;
  }
  return points;
}

// ============================================================================
// 7. ANALYTICS ENGINE & PROGRESSION ENGINE
// ============================================================================

export function computeMultiplicationAnalytics(
  profilesMap = {},
  range = ADAPTIVE_CONFIG.defaultRange
) {
  const min = range.min || 1;
  const max = range.max || 12;
  const allFacts = getAllCanonicalFacts(min, max);

  let practisedCount = 0;
  let masteredCount = 0;
  let learningCount = 0;
  let strugglingCount = 0;
  let masterySumPractised = 0;
  let dueReviewCount = 0;
  const now = Date.now();

  const factList = allFacts.map((f) => {
    const p = profilesMap[f.canonicalId] || createEmptyFactProfile(f.a, f.b);
    const isPractised = p.totalAttempts > 0;
    if (isPractised) {
      practisedCount += 1;
      masterySumPractised += p.masteryScore;
      if (p.masteryStatus === 'mastered') masteredCount += 1;
      else if (p.masteryStatus === 'learning') learningCount += 1;
      else strugglingCount += 1;
      if (p.nextReviewAt && new Date(p.nextReviewAt).getTime() <= now) {
        dueReviewCount += 1;
      }
    }
    return p;
  });

  // Table-level aggregation (1x .. 12x)
  const tableMastery = [];
  for (let t = min; t <= max; t++) {
    const related = factList.filter((f) => f.a === t || f.b === t);
    const practised = related.filter((f) => f.totalAttempts > 0);
    const avgMastery = practised.length
      ? Math.round(practised.reduce((s, f) => s + f.masteryScore, 0) / practised.length)
      : null;
    const coveragePct = Math.round((practised.length / related.length) * 100);
    tableMastery.push({
      table: t,
      totalFacts: related.length,
      practisedFacts: practised.length,
      coveragePct,
      avgMastery,
      status:
        avgMastery === null
          ? 'unpractised'
          : avgMastery >= ADAPTIVE_CONFIG.statusThresholds.mastered
            ? 'mastered'
            : avgMastery >= ADAPTIVE_CONFIG.statusThresholds.learning
              ? 'learning'
              : 'struggling',
    });
  }

  const totalFacts = allFacts.length;
  const coveragePct = totalFacts ? Math.round((practisedCount / totalFacts) * 100) : 0;
  const overallMasteryPct = practisedCount
    ? Math.round(masterySumPractised / practisedCount)
    : 0;

  return {
    totalFacts,
    practisedCount,
    unpractisedCount: totalFacts - practisedCount,
    masteredCount,
    learningCount,
    strugglingCount,
    dueReviewCount,
    coveragePct,
    overallMasteryPct,
    tableMastery,
    factList,
  };
}
