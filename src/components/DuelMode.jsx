import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  FRACTIONS,
  formatTime,
  generateSpeedMathQuestion,
  isAcceptedFractionAnswer,
} from '../data/mathData';
import {
  closeDuelRoom,
  createDuelRoom,
  fetchDuelHistory,
  fetchDuelRoom,
  joinDuelRoom,
  submitDuelAnswer,
} from '../lib/api';
import { SegmentedControl, useSmoothScroll } from '../lib/motion';
import { IconAlert, IconBack, IconCheck, IconClock, IconRefresh } from './Icons';

const OP_CHOICES = [
  { id: 'add', label: '+ Tambah' },
  { id: 'sub', label: '− Kurang' },
  { id: 'mul', label: '× Kali' },
  { id: 'div', label: '÷ Bagi' },
];

const DURATION_CHOICES = [
  { sec: 60, label: '1 Menit' },
  { sec: 120, label: '2 Menit' },
  { sec: 180, label: '3 Menit' },
  { sec: 0, label: 'Tanpa Batas' },
];

function buildDuelQuestions(topic, ops, count) {
  const list = [];
  const activeOps = ops && ops.length ? ops : ['add', 'sub', 'mul', 'div'];
  for (let i = 0; i < count; i++) {
    if (topic === 'fractions') {
      const item = FRACTIONS[Math.floor(Math.random() * FRACTIONS.length)];
      const modes = ['fractionToDecimal', 'fractionToPercent', 'decimalToFraction', 'percentToFraction'];
      const mode = modes[i % modes.length];
      let prompt = '';
      let display = '';
      let correctDisplay = '';
      if (mode === 'fractionToDecimal') {
        prompt = 'Ubah pecahan ke desimal';
        display = item.fraction;
        correctDisplay = item.decimalDisplay;
      } else if (mode === 'fractionToPercent') {
        prompt = 'Ubah pecahan ke persen';
        display = item.fraction;
        correctDisplay = item.percentDisplay;
      } else if (mode === 'decimalToFraction') {
        prompt = 'Ubah desimal ke pecahan';
        display = item.decimalDisplay;
        correctDisplay = item.fraction;
      } else {
        prompt = 'Ubah persen ke pecahan';
        display = item.percentDisplay;
        correctDisplay = item.fraction;
      }
      list.push({ id: `dq-${i}`, kind: 'fraction', mode, item, prompt, display, correctDisplay });
    } else {
      const q = generateSpeedMathQuestion(activeOps, 50, false);
      list.push({ id: `dq-${i}`, kind: 'math', ...q });
    }
  }
  return list;
}

// Karakter SVG bergaya kartun referensi: Tim Biru (kiri) vs Tim Merah (kanan) menarik tali dengan pita merah di tengah
function TugOfWarCharacterArena({ host, guest, tugPosition, role, prefersReducedMotion }) {
  const clamped = Math.max(-100, Math.min(100, Number(tugPosition) || 0));
  // Offset horizontal dalam koordinat SVG viewBox 520 (-65..+65)
  const shiftX = clamped * 0.65;
  const hostAvg = host?.answered ? (host.totalTimeMs / host.answered / 1000).toFixed(1) : '0.0';
  const guestAvg = guest?.answered ? (guest.totalTimeMs / guest.answered / 1000).toFixed(1) : '0.0';

  const pullBob = prefersReducedMotion
    ? undefined
    : {
        x: [0, -2.5, 0],
        rotate: [0, -2, 0],
      };

  const pullBobRight = prefersReducedMotion
    ? undefined
    : {
        x: [0, 2.5, 0],
        rotate: [0, 2, 0],
      };

  return (
    <div className="rounded-[12px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] p-4 space-y-2.5 shadow-[var(--shadow-sm)]">
      {/* Info Skor & Kecepatan */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="space-y-0.5">
          <p className="font-bold text-[#1d4ed8]">
            {host?.name || 'Tim Biru'} {role === 'host' && <span>(Kamu)</span>}
          </p>
          <p className="font-math text-[11px] text-[var(--color-slate-veil)]">
            Skor <strong className="text-[var(--color-ink-charcoal)]">{host?.score || 0}</strong> ·{' '}
            {host?.answered || 0} soal · {hostAvg}s/soal
          </p>
        </div>

        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-[200px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] text-[var(--color-slate-veil)]">
          Tarik Tambang
        </span>

        <div className="space-y-0.5 text-right">
          <p className="font-bold text-[#dc2626]">
            {guest?.name || 'Tim Merah'} {role === 'guest' && <span>(Kamu)</span>}
          </p>
          <p className="font-math text-[11px] text-[var(--color-slate-veil)]">
            Skor <strong className="text-[var(--color-ink-charcoal)]">{guest?.score || 0}</strong> ·{' '}
            {guest?.answered || 0} soal · {guestAvg}s/soal
          </p>
        </div>
      </div>

      {/* Arena Karakter SVG Bergerak */}
      <div className="rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] overflow-hidden">
        <svg
          viewBox="0 0 520 132"
          className="w-full h-28 sm:h-32"
          role="img"
          aria-label="Animasi tarik tambang antara Tim Biru dan Tim Merah"
        >
          {/* Garis tanah & garis tengah */}
          <line x1="16" y1="116" x2="504" y2="116" stroke="#d9dde8" strokeWidth="2" />
          <line
            x1="260"
            y1="14"
            x2="260"
            y2="122"
            stroke="#939bb4"
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* Grup Tali + Karakter yang bergeser sesuai tugPosition */}
          <motion.g
            animate={{ x: shiftX }}
            transition={
              prefersReducedMotion
                ? { duration: 0.05 }
                : { type: 'spring', stiffness: 220, damping: 20 }
            }
          >
            {/* Tali tambang */}
            <path
              d="M 78 76 Q 170 79 260 75 Q 350 79 442 76"
              fill="none"
              stroke="#b47b39"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
            <path
              d="M 78 76 Q 170 79 260 75 Q 350 79 442 76"
              fill="none"
              stroke="#e0a958"
              strokeWidth="2.2"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />

            {/* Pita Merah Penanda Tengah */}
            <g transform="translate(260, 75)">
              <rect x="-5" y="-5" width="10" height="10" rx="2" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
              <path d="M -2 4 L -8 24 L 3 19 L 5 4 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.5" />
            </g>

            {/* TIM BIRU (Kiri - 2 karakter menarik ke kiri) */}
            <motion.g
              animate={pullBob}
              transition={{ repeat: Infinity, duration: 0.75, ease: 'easeInOut' }}
              style={{ transformOrigin: '145px 95px' }}
            >
              {/* Karakter Biru Belakang */}
              <g transform="translate(96, 36)">
                <line x1="16" y1="54" x2="6" y2="76" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
                <line x1="26" y1="54" x2="36" y2="76" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
                <rect x="10" y="34" width="22" height="24" rx="6" fill="#2563eb" stroke="#1e293b" strokeWidth="2" />
                <circle cx="21" cy="20" r="13" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
                <path d="M 8 17 Q 21 6 34 17 Z" fill="#92400e" stroke="#1e293b" strokeWidth="1.5" />
                <rect x="9" y="13" width="24" height="5" rx="2" fill="#2563eb" stroke="#1e293b" strokeWidth="1.2" />
                <line x1="22" y1="42" x2="42" y2="40" stroke="#fed7aa" strokeWidth="5" strokeLinecap="round" />
              </g>

              {/* Karakter Biru Depan (Kapten) */}
              <g transform="translate(152, 28)">
                <line x1="18" y1="62" x2="6" y2="84" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="28" y1="62" x2="40" y2="84" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
                <rect x="11" y="38" width="24" height="27" rx="7" fill="#2563eb" stroke="#1e293b" strokeWidth="2" />
                <circle cx="23" cy="21" r="14.5" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
                <path d="M 9 18 L 15 4 L 24 10 L 32 5 L 37 18 Z" fill="#451a03" stroke="#1e293b" strokeWidth="1.5" />
                <rect x="9" y="13" width="28" height="6" rx="2" fill="#2563eb" stroke="#1e293b" strokeWidth="1.2" />
                <circle cx="28" cy="21" r="2" fill="#1e293b" />
                <line x1="24" y1="48" x2="48" y2="47" stroke="#fed7aa" strokeWidth="5.5" strokeLinecap="round" />
              </g>
            </motion.g>

            {/* TIM MERAH (Kanan - 2 karakter menarik ke kanan) */}
            <motion.g
              animate={pullBobRight}
              transition={{ repeat: Infinity, duration: 0.75, ease: 'easeInOut' }}
              style={{ transformOrigin: '375px 95px' }}
            >
              {/* Karakter Merah Depan (Kapten) */}
              <g transform="translate(322, 28)">
                <line x1="18" y1="62" x2="6" y2="84" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="28" y1="62" x2="40" y2="84" stroke="#1e293b" strokeWidth="5.5" strokeLinecap="round" />
                <rect x="11" y="38" width="24" height="27" rx="7" fill="#dc2626" stroke="#1e293b" strokeWidth="2" />
                <circle cx="23" cy="21" r="14.5" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
                <path d="M 9 18 L 14 5 L 23 10 L 31 4 L 37 18 Z" fill="#27272a" stroke="#1e293b" strokeWidth="1.5" />
                <rect x="9" y="13" width="28" height="6" rx="2" fill="#dc2626" stroke="#1e293b" strokeWidth="1.2" />
                <circle cx="18" cy="21" r="2" fill="#1e293b" />
                <line x1="22" y1="48" x2="-2" y2="47" stroke="#fed7aa" strokeWidth="5.5" strokeLinecap="round" />
              </g>

              {/* Karakter Merah Belakang */}
              <g transform="translate(382, 36)">
                <line x1="16" y1="54" x2="6" y2="76" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
                <line x1="26" y1="54" x2="36" y2="76" stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
                <rect x="10" y="34" width="22" height="24" rx="6" fill="#dc2626" stroke="#1e293b" strokeWidth="2" />
                <circle cx="21" cy="20" r="13" fill="#fed7aa" stroke="#1e293b" strokeWidth="2" />
                <path d="M 8 17 Q 21 5 34 17 Z" fill="#ca8a04" stroke="#1e293b" strokeWidth="1.5" />
                <rect x="9" y="13" width="24" height="5" rx="2" fill="#dc2626" stroke="#1e293b" strokeWidth="1.2" />
                <line x1="20" y1="42" x2="0" y2="40" stroke="#fed7aa" strokeWidth="5" strokeLinecap="round" />
              </g>
            </motion.g>
          </motion.g>
        </svg>
      </div>

      <p className="text-[11px] text-center text-[var(--color-slate-veil)]">
        {clamped < -10
          ? `Tim Biru (${host?.name || 'Host'}) menarik kuat ke kiri!`
          : clamped > 10
            ? `Tim Merah (${guest?.name || 'Guest'}) menarik kuat ke kanan!`
            : 'Seimbang! Jawab benar lebih cepat dan selesaikan semua soal duluan untuk menang.'}
      </p>
    </div>
  );
}

export default function DuelMode({ user, onBack }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [lobbyTab, setLobbyTab] = useState('create');
  const [playerName, setPlayerName] = useState(user?.nama || '');
  const [joinCode, setJoinCode] = useState('');
  const [topic, setTopic] = useState('speedMath');
  const [selectedOps, setSelectedOps] = useState(['add', 'sub', 'mul', 'div']);
  const [durationSec, setDurationSec] = useState(120);
  const [count, setCount] = useState(10);

  const [room, setRoom] = useState(null);
  const [role, setRole] = useState(null);
  const [history, setHistory] = useState([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [remainingMs, setRemainingMs] = useState(null);

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [localDone, setLocalDone] = useState(false);

  const inputRef = useRef(null);
  const qStartRef = useRef(Date.now());
  const timerRef = useRef(null);

  const loadHistory = () => {
    fetchDuelHistory()
      .then((res) => setHistory(res.history || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, []);

  // Polling real-time status room tiap 1 detik
  useEffect(() => {
    if (!room?.code || room.status === 'finished' || room.status === 'closed') return undefined;
    const poll = setInterval(() => {
      fetchDuelRoom(room.code)
        .then((res) => {
          if (res.room) {
            setRoom(res.room);
            if (res.room.status === 'finished') loadHistory();
          }
        })
        .catch(() => {});
    }, 1000);
    return () => clearInterval(poll);
  }, [room?.code, room?.status]);

  // Countdown timer lokal saat bermain
  useEffect(() => {
    if (!room || room.status !== 'playing' || !room.durationSec || !room.startedAt) {
      setRemainingMs(null);
      return undefined;
    }
    const endTs = new Date(room.startedAt).getTime() + room.durationSec * 1000;
    const tick = () => setRemainingMs(Math.max(0, endTs - Date.now()));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [room]);

  useEffect(() => {
    if (room?.status === 'playing' && !localDone) {
      qStartRef.current = Date.now();
      setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
    }
  }, [room?.status, localDone]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const toggleOp = (opId) => {
    setSelectedOps((prev) => {
      if (prev.includes(opId)) {
        return prev.length > 1 ? prev.filter((item) => item !== opId) : prev;
      }
      return [...prev, opId];
    });
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = buildDuelQuestions(topic, selectedOps, count);
      const res = await createDuelRoom({
        hostName: playerName.trim() || 'Pemain 1',
        topic,
        ops: selectedOps,
        durationSec,
        questions: qs,
      });
      setRoom(res.room);
      setRole('host');
      setIndex(0);
      setLocalDone(false);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal membuat room duel.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (code.length < 4) {
      setErrorMsg('Masukkan kode room 6 karakter dari temanmu.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await joinDuelRoom({
        code,
        guestName: playerName.trim() || 'Pemain 2',
      });
      setRoom(res.room);
      setRole('guest');
      setIndex(0);
      setLocalDone(false);
    } catch (err) {
      setErrorMsg(err.message || 'Gagal bergabung ke room.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseRoom = async () => {
    if (room?.code) {
      await closeDuelRoom(room.code).catch(() => {});
    }
    resetToLobby();
  };

  const handleCopyCode = () => {
    if (!room?.code) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const currentQ = room?.questions?.[index];
  const needsSlash =
    currentQ?.kind === 'fraction' &&
    (currentQ.mode === 'decimalToFraction' || currentQ.mode === 'percentToFraction');

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!currentQ || feedback || localDone || room?.status !== 'playing') return;
    const trimmed = answer.trim();
    if (!trimmed) return;

    const timeMs = Date.now() - qStartRef.current;
    let isCorrect = false;
    let correctDisplay = '';

    if (currentQ.kind === 'fraction') {
      isCorrect = isAcceptedFractionAnswer(trimmed, currentQ.item, currentQ.mode);
      correctDisplay = currentQ.correctDisplay;
    } else {
      const parsed = parseInt(trimmed, 10);
      isCorrect = !Number.isNaN(parsed) && parsed === currentQ.answer;
      correctDisplay = String(currentQ.answer);
    }

    const isLast = index + 1 >= room.questions.length;
    setFeedback({
      ok: isCorrect,
      message: isCorrect
        ? timeMs < 2500
          ? 'Kilat! Tarik kuat!'
          : 'Benar! Tarik tali!'
        : `Salah. Kunci: ${correctDisplay}`,
    });

    submitDuelAnswer(room.code, {
      role,
      isCorrect,
      timeMs,
      finished: isLast,
    })
      .then((res) => {
        if (res.room) {
          setRoom(res.room);
          if (res.room.status === 'finished') loadHistory();
        }
      })
      .catch(() => {});

    timerRef.current = setTimeout(() => {
      if (isLast) {
        setLocalDone(true);
        setFeedback(null);
      } else {
        setIndex((i) => i + 1);
        setAnswer('');
        setFeedback(null);
        qStartRef.current = Date.now();
        inputRef.current?.focus({ preventScroll: true });
      }
    }, isCorrect ? 500 : 950);

    inputRef.current?.focus({ preventScroll: true });
  };

  const resetToLobby = () => {
    setRoom(null);
    setRole(null);
    setIndex(0);
    setAnswer('');
    setFeedback(null);
    setLocalDone(false);
    setErrorMsg('');
    loadHistory();
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-[var(--color-mist-border)]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="qz-btn-utility min-h-[40px] px-3 py-1.5 text-sm inline-flex items-center gap-1.5"
          >
            <IconBack className="w-4 h-4" />
            <span>Topik</span>
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold text-[var(--color-ink-charcoal)]">
            Mode Duel Online
          </h1>
        </div>

        {room && (room.status === 'waiting' || room.status === 'playing') && (
          <button
            type="button"
            onClick={handleCloseRoom}
            className="min-h-[38px] px-3.5 rounded-[4px] border border-[var(--color-wrong)] bg-[var(--color-wrong-bg)] text-[var(--color-wrong)] text-xs font-semibold"
          >
            Tutup Room
          </button>
        )}
      </div>

      {/* LOBBY */}
      {!room && (
        <div className="space-y-5">
          <section className="qz-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-[var(--color-slate-veil)]">
                Buat room untuk atur operasi &amp; waktu, atau masukkan kode room temanmu.
              </p>
              <SegmentedControl
                ariaLabel="Pilih mode lobby duel"
                layoutId="duel-lobby-tabs"
                value={lobbyTab}
                onChange={(v) => {
                  setLobbyTab(v);
                  setErrorMsg('');
                }}
                options={[
                  { id: 'create', label: 'Buat Room' },
                  { id: 'join', label: 'Gabung Kode' },
                ]}
              />
            </div>

            {lobbyTab === 'create' ? (
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="duel-host-name" className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                    Namamu (Tim Biru)
                  </label>
                  <input
                    id="duel-host-name"
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Contoh: Fata"
                    className="qz-input w-full min-h-[42px] px-3.5 text-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                    Topik Duel
                  </span>
                  <SegmentedControl
                    ariaLabel="Topik duel online"
                    layoutId="duel-online-topic"
                    value={topic}
                    onChange={setTopic}
                    options={[
                      { id: 'speedMath', label: 'Hitung Cepat' },
                      { id: 'fractions', label: 'Pecahan Istimewa' },
                    ]}
                  />
                </div>

                {topic === 'speedMath' && (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                      Pilih Operasi (minimal 1)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {OP_CHOICES.map((op) => {
                        const active = selectedOps.includes(op.id);
                        return (
                          <button
                            key={op.id}
                            type="button"
                            onClick={() => toggleOp(op.id)}
                            aria-pressed={active}
                            className={`min-h-[38px] px-3.5 text-xs sm:text-sm ${
                              active ? 'qz-btn-pill' : 'qz-btn-utility'
                            }`}
                          >
                            {op.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                      Batas Waktu Duel
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {DURATION_CHOICES.map((d) => (
                        <button
                          key={d.sec}
                          type="button"
                          onClick={() => setDurationSec(d.sec)}
                          className={`min-h-[36px] px-3 text-xs ${
                            durationSec === d.sec ? 'qz-btn-pill' : 'qz-btn-utility'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                      Jumlah Soal
                    </span>
                    <div className="flex gap-2">
                      {[10, 15, 20].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setCount(n)}
                          className={`min-h-[36px] px-3.5 text-xs ${
                            count === n ? 'qz-btn-pill' : 'qz-btn-utility'
                          }`}
                        >
                          {n} Soal
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-semibold text-[var(--color-wrong)] flex items-center gap-1.5">
                    <IconAlert className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="qz-btn-pill w-full min-h-[46px] text-sm sm:text-base"
                >
                  {loading ? 'Membuat Room...' : 'Buat Room & Dapatkan Kode'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleJoinRoom} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="duel-guest-name" className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                    Namamu (Tim Merah)
                  </label>
                  <input
                    id="duel-guest-name"
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Contoh: Budi"
                    className="qz-input w-full min-h-[42px] px-3.5 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="duel-room-code" className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                    Kode Room (6 Karakter)
                  </label>
                  <input
                    id="duel-room-code"
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                    placeholder="Contoh: M7K4P2"
                    className="qz-input w-full min-h-[50px] px-4 text-center font-math text-2xl font-bold tracking-widest uppercase"
                  />
                </div>

                {errorMsg && (
                  <p role="alert" className="text-xs font-semibold text-[var(--color-wrong)] flex items-center gap-1.5">
                    <IconAlert className="w-4 h-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="qz-btn-pill w-full min-h-[46px] text-sm sm:text-base"
                >
                  {loading ? 'Menghubungkan...' : 'Gabung & Mulai Duel'}
                </button>
              </form>
            )}
          </section>

          {/* RIWAYAT DUEL TERAKHIR */}
          <section className="qz-card p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--color-mist-border)] pb-2.5">
              <h2 className="text-sm font-semibold text-[var(--color-ink-charcoal)]">
                Riwayat Duel Terakhir ({history.length})
              </h2>
              <button
                type="button"
                onClick={loadHistory}
                className="text-xs font-semibold text-[var(--color-iris-bolt)] hover:underline"
              >
                Segarkan
              </button>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-[var(--color-slate-veil)] py-4 text-center">
                Belum ada riwayat pertandingan duel yang selesai.
              </p>
            ) : (
              <ul className="space-y-2">
                {history.map((h) => {
                  const dateStr = h.createdAt
                    ? new Date(h.createdAt).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '-';
                  return (
                    <li
                      key={h.code}
                      className="p-3 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[var(--color-ink-charcoal)]">
                          <span className="text-[#1d4ed8]">{h.host?.name}</span> ({h.host?.score || 0}) vs{' '}
                          <span className="text-[#dc2626]">{h.guest?.name}</span> ({h.guest?.score || 0})
                        </p>
                        <p className="text-[11px] text-[var(--color-slate-veil)]">
                          {h.topic === 'fractions' ? 'Pecahan Istimewa' : 'Hitung Cepat'} · {h.questionCount} soal · {dateStr}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-[200px] bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)] font-semibold self-start sm:self-center shrink-0">
                        {h.winnerRole === 'draw' ? 'Seri' : `Menang: ${h.winnerName}`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* ROOM DITUTUP */}
      {room && room.status === 'closed' && (
        <section className="qz-card p-6 text-center space-y-4">
          <h2 className="text-lg font-bold text-[var(--color-ink-charcoal)]">
            Room {room.code} Ditutup
          </h2>
          <p className="text-sm text-[var(--color-slate-veil)]">
            Pertandingan telah dihentikan oleh salah satu pemain.
          </p>
          <button type="button" onClick={resetToLobby} className="qz-btn-pill min-h-[42px] px-6 text-sm">
            Kembali ke Lobby Duel
          </button>
        </section>
      )}

      {/* WAITING ROOM */}
      {room && room.status === 'waiting' && (
        <section className="qz-card p-6 sm:p-8 text-center space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--color-ink-charcoal)]">
              Menunggu Lawan Bergabung...
            </h2>
            <p className="text-sm text-[var(--color-slate-veil)]">
              Bagikan kode ini ke temanmu. Duel langsung dimulai begitu lawan masuk.
            </p>
          </div>

          <div className="py-5 px-6 rounded-[12px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] inline-block">
            <p className="font-math text-4xl sm:text-5xl font-bold tracking-[0.2em] text-[var(--color-iris-bolt)]">
              {room.code}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button type="button" onClick={handleCopyCode} className="qz-btn-pill min-h-[42px] px-6 text-sm">
              {copied ? 'Kode Tersalin!' : 'Salin Kode Room'}
            </button>
            <button type="button" onClick={handleCloseRoom} className="qz-btn-utility min-h-[42px] px-5 text-sm">
              Tutup Room
            </button>
          </div>
        </section>
      )}

      {/* PLAYING */}
      {room && room.status === 'playing' && (
        <div className="space-y-4">
          <TugOfWarCharacterArena
            host={room.host}
            guest={room.guest}
            tugPosition={room.tugPosition}
            role={role}
            prefersReducedMotion={prefersReducedMotion}
          />

          {currentQ && !localDone && (
            <section className="qz-card p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-[var(--color-slate-veil)]">
                  Soal <strong className="font-math text-[var(--color-iris-bolt)]">{index + 1} / {room.questions.length}</strong>
                </span>
                {remainingMs !== null && (
                  <span className="inline-flex items-center gap-1 font-math font-bold text-[var(--color-ink-charcoal)] px-2.5 py-1 rounded-[4px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)]">
                    <IconClock className="w-3.5 h-3.5 text-[var(--color-slate-veil)]" />
                    <span>{formatTime(remainingMs)}</span>
                  </span>
                )}
              </div>

              <div className="py-6 px-4 rounded-[8px] bg-[var(--color-lilac-wash)] text-center space-y-1">
                {currentQ.kind === 'fraction' && (
                  <p className="text-xs font-semibold text-[var(--color-slate-veil)]">{currentQ.prompt}</p>
                )}
                <p className="font-math text-4xl sm:text-5xl font-bold text-[var(--color-ink-charcoal)]">
                  {currentQ.kind === 'fraction' ? currentQ.display : currentQ.text}
                </p>
              </div>

              <form onSubmit={handleSubmitAnswer} className="space-y-3">
                <div className="flex items-stretch gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    inputMode={currentQ.kind === 'fraction' ? 'decimal' : 'numeric'}
                    pattern={currentQ.kind === 'fraction' ? undefined : '[0-9]*'}
                    enterKeyHint="send"
                    autoFocus
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Ketik jawaban..."
                    autoComplete="off"
                    className="qz-input flex-1 min-w-0 min-h-[56px] px-4 py-3 text-center font-math text-2xl sm:text-3xl font-bold placeholder:text-base placeholder:font-normal"
                  />
                  {needsSlash && (
                    <button
                      type="button"
                      aria-label="Masukkan tanda per (/)"
                      onPointerDown={(e) => e.preventDefault()}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        if (!answer.includes('/')) setAnswer((prev) => `${prev}/`);
                        inputRef.current?.focus({ preventScroll: true });
                      }}
                      className="qz-btn-utility min-w-[56px] min-h-[56px] px-4 font-math text-2xl font-bold text-[var(--color-iris-bolt)] shrink-0"
                    >
                      /
                    </button>
                  )}
                </div>

                {feedback && (
                  <div
                    role="status"
                    aria-live="polite"
                    className={`p-3 rounded-[8px] border text-xs font-semibold flex items-center gap-2 ${
                      feedback.ok
                        ? 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)]'
                        : 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)]'
                    }`}
                  >
                    {feedback.ok ? (
                      <IconCheck className="w-4 h-4 shrink-0" />
                    ) : (
                      <IconAlert className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}

                <button
                  type="submit"
                  onPointerDown={(e) => e.preventDefault()}
                  onMouseDown={(e) => e.preventDefault()}
                  className="qz-btn-pill w-full min-h-[48px] text-base"
                >
                  Jawab &amp; Tarik Tali
                </button>
              </form>
            </section>
          )}
        </div>
      )}

      {/* FINISHED */}
      {room && room.status === 'finished' && (
        <section className="qz-card p-6 space-y-5">
          <TugOfWarCharacterArena
            host={room.host}
            guest={room.guest}
            tugPosition={room.tugPosition}
            role={role}
            prefersReducedMotion={prefersReducedMotion}
          />

          <div className="p-4 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] text-center space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--color-iris-bolt)]">
              {room.winnerRole === 'draw' ? 'Hasil Seri!' : `${room.winnerName} Menang!`}
            </h2>
            {room.winReason && (
              <p className="text-xs font-semibold text-[var(--color-deep-indigo)]">
                {room.winReason}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 font-math">
            {[
              { p: room.host, color: 'text-[#1d4ed8]' },
              { p: room.guest, color: 'text-[#dc2626]' },
            ].map(({ p, color }, idx) => {
              const acc = room.questionCount ? Math.round((p.correct / room.questionCount) * 100) : 0;
              const avgSec = p.answered ? (p.totalTimeMs / p.answered / 1000).toFixed(1) : '0.0';
              return (
                <div
                  key={idx}
                  className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-1"
                >
                  <p className={`font-sans text-xs font-bold truncate ${color}`}>{p.name}</p>
                  <p className="text-3xl font-bold text-[var(--color-ink-charcoal)]">{p.score}</p>
                  <p className="font-sans text-xs text-[var(--color-deep-indigo)]">
                    Benar {p.correct}/{p.answered} ({acc}%) · {avgSec}s/soal
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={resetToLobby}
              className="qz-btn-pill flex-1 min-h-[44px] px-5 text-sm inline-flex items-center justify-center gap-1.5"
            >
              <IconRefresh className="w-4 h-4" />
              <span>Duel Lagi &amp; Lihat Riwayat</span>
            </button>
            <button
              type="button"
              onClick={onBack}
              className="qz-btn-pill-outline flex-1 min-h-[44px] px-5 text-sm"
            >
              Kembali ke Topik
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
