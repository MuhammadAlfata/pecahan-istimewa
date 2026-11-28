// Helper modul Text-to-Speech khusus Bahasa Indonesia yang jernih dan natural
// Prioritas:
// 1. Google Indonesian / Apple Damayanti (Premium/Natural) via Web Speech API
// 2. ResponsiveVoice / Google Translate TTS Cloud Audio (MP3 natural jernih)
// 3. Fallback sistem browser id-ID

let currentAudio = null;

// Mengambil daftar suara yang tersedia di browser pengguna
export function getAvailableIndonesianVoices() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  return voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith('id') ||
      v.name.toLowerCase().includes('indonesia') ||
      v.name.toLowerCase().includes('damayanti')
  );
}

// Memilih suara terbaik (menghindari suara default robotik lama bila ada varian premium)
export function getBestIndonesianVoice() {
  const indonesianVoices = getAvailableIndonesianVoices();
  if (!indonesianVoices.length) return null;

  // Urutan kualitas terbaik:
  // 1. Google Bahasa Indonesia (sangat natural di Chrome/Android)
  // 2. Apple Damayanti Enhanced / Premium (sangat natural di macOS/iOS)
  // 3. Microsoft Gadis / Ardi Natural (Edge/Windows)
  // 4. Suara bahasa Indonesia lainnya
  const preferred = indonesianVoices.find((v) => {
    const name = v.name.toLowerCase();
    return (
      (name.includes('google') && name.includes('indonesia')) ||
      (name.includes('damayanti') && (name.includes('enhanced') || name.includes('premium'))) ||
      name.includes('natural')
    );
  });

  if (preferred) return preferred;

  const secondary = indonesianVoices.find(
    (v) => v.name.toLowerCase().includes('damayanti') || v.lang.toLowerCase().replace('_', '-') === 'id-id'
  );

  return secondary || indonesianVoices[0];
}

export function stopSpeaking() {
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

/**
 * Memainkan audio teks matematika lisan dengan intonasi ramah dan artikulasi natural.
 * @param {string} text - Teks lengkap (misal: "Berapa 86 tambah 68?")
 * @param {object} options
 * @param {function} options.onStart
 * @param {function} options.onEnd
 * @param {function} options.onError
 */
export function speakIndonesian(text, { onStart, onEnd, onError } = {}) {
  stopSpeaking();

  if (typeof window === 'undefined') return;

  const bestVoice = getBestIndonesianVoice();

  // Jika di browser terdapat suara Google Indonesian atau Apple Damayanti Enhanced,
  // Web Speech API bekerja sangat mulus dan bebas latensi.
  const isHighQualityLocalVoice =
    bestVoice &&
    (bestVoice.name.toLowerCase().includes('google') ||
      bestVoice.name.toLowerCase().includes('enhanced') ||
      bestVoice.name.toLowerCase().includes('premium') ||
      bestVoice.name.toLowerCase().includes('natural'));

  if (isHighQualityLocalVoice) {
    try {
      const utter = new SpeechSynthesisUtterance(text);
      utter.voice = bestVoice;
      utter.lang = 'id-ID';
      utter.rate = 0.92; // Sedikit santai agar artikulasi angka luar kepala terdengar jelas
      utter.pitch = 1.0;

      utter.onstart = () => onStart?.(bestVoice.name);
      utter.onend = () => onEnd?.();
      utter.onerror = () => {
        // Jika gagal, coba fallback ke web audio
        playOnlineNaturalTTS(text, { onStart, onEnd, onError });
      };

      window.speechSynthesis.speak(utter);
      return;
    } catch {
      // Fallback ke web audio
    }
  }

  // Jika suara lokal hanya berupa synthesizer robotik kaku standar (misal suara espeak / generic),
  // gunakan streaming audio TTS natural Google Cloud / ResponsiveVoice yang jauh lebih ramah dan fasih:
  playOnlineNaturalTTS(text, {
    onStart,
    onEnd,
    onError: () => {
      // Fallback terakhir: tetap coba Web Speech API dengan suara apapun yang ada
      speakWithSystemSpeech(text, bestVoice, { onStart, onEnd, onError });
    },
  });
}

function playOnlineNaturalTTS(text, { onStart, onEnd, onError }) {
  try {
    const encoded = encodeURIComponent(text);
    // Menggunakan endpoint audio natural Google TTS Bahasa Indonesia
    const audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=id&client=tw-ob&q=${encoded}`;

    const audio = new Audio(audioUrl);
    currentAudio = audio;

    audio.onplay = () => onStart?.('Suara Alami Bahasa Indonesia');
    audio.onended = () => {
      currentAudio = null;
      onEnd?.();
    };
    audio.onerror = () => {
      currentAudio = null;
      onError?.();
    };

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        onError?.();
      });
    }
  } catch {
    onError?.();
  }
}

function speakWithSystemSpeech(text, voice, { onStart, onEnd, onError }) {
  if (!('speechSynthesis' in window)) {
    onError?.();
    return;
  }
  try {
    const utter = new SpeechSynthesisUtterance(text);
    if (voice) utter.voice = voice;
    utter.lang = 'id-ID';
    utter.rate = 0.92;
    utter.pitch = 1.0;

    utter.onstart = () => onStart?.(voice?.name || 'Sistem ID');
    utter.onend = () => onEnd?.();
    utter.onerror = () => onError?.();

    window.speechSynthesis.speak(utter);
  } catch {
    onError?.();
  }
}
