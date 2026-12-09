// Web Audio API sound generator for Pomodoro & Question Pacer alerts

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  getAudioContext();
}

function playTone(freq, startTime, duration, volume = 0.25, type = 'sine') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Warning sound played when the countdown reaches the configured warning threshold (e.g., 5 seconds left).
 */
export function playWarningAlert() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(880, now, 0.14, 0.28, 'triangle');
  playTone(880, now + 0.18, 0.14, 0.28, 'triangle');
}

/**
 * Soft tick for the final countdown seconds (e.g., 4, 3, 2, 1).
 */
export function playCountdownTick() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(660, now, 0.08, 0.16, 'sine');
}

/**
 * Distinct chime when a question / phase finishes.
 */
export function playPhaseEndChime() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playTone(587.33, now, 0.16, 0.26, 'sine'); // D5
  playTone(880.0, now + 0.15, 0.28, 0.3, 'sine'); // A5
}

/**
 * Celebratory chord when all questions or a full session finishes.
 */
export function playSessionCompleteSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
  notes.forEach((freq, idx) => {
    playTone(freq, now + idx * 0.11, 0.35, 0.24, 'sine');
  });
}
