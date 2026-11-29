import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  FRACTIONS,
  generateSpeedMathQuestion,
  isAcceptedFractionAnswer,
} from '../data/mathData';
import {
  createDuelRoom,
  fetchDuelRoom,
  joinDuelRoom,
  submitDuelAnswer,
} from '../lib/api';
import { SegmentedControl, useSmoothScroll } from '../lib/motion';
import { IconAlert, IconBack, IconCheck, IconRefresh } from './Icons';

function buildDuelQuestions(topic, count) {
  const list = [];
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
      const q = generateSpeedMathQuestion(['add', 'sub', 'mul', 'div'], 50, false);
      list.push({ id: `dq-${i}`, kind: 'math', ...q });
    }
  }
  return list;
}

function TugOfWarBar({ host, guest, tugPosition, role, prefersReducedMotion }) {
  // tugPosition: -100 (Host kiri) .. 0 (tengah) .. +100 (Guest kanan)
  const clamped = Math.max(-100, Math.min(100, Number(tugPosition) || 0));
  const leftPercent = 50 + clamped * 0.44; // range 6% .. 94%
  const hostAvg = host?.answered ? (host.totalTimeMs / host.answered / 1000).toFixed(1) : '0.0';
  const guestAvg = guest?.answered ? (guest.totalTimeMs / guest.answered / 1000).toFixed(1) : '0.0';

  return (
    <div className="rounded-[12px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="space-y-0.5">
          <p className="font-bold text-[var(--color-ink-charcoal)]">
            {host?.name || 'Host'} {role === 'host' && <span className="text-[var(--color-iris-bolt)]">(Kamu)</span>}
          </p>
          <p className="font-math text-[11px] text-[var(--color-slate-veil)]">
            Skor <strong className="text-[var(--color-iris-bolt)]">{host?.score || 0}</strong> · {hostAvg}s/soal
          </p>
        </div>

        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-[200px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] text-[var(--color-slate-veil)]">
          Tarik Tambang
        </span>

        <div className="space-y-0.5 text-right">
          <p className="font-bold text-[var(--color-ink-charcoal)]">
            {guest?.name || 'Menunggu...'} {role === 'guest' && <span className="text-[var(--color-iris-bolt)]">(Kamu)</span>}
          </p>
          <p className="font-math text-[11px] text-[var(--color-slate-veil)]">
            Skor <strong className="text-[var(--color-iris-bolt)]">{guest?.score || 0}</strong> · {guestAvg}s/soal
          </p>
        </div>
      </div>

      {/* Arena Tali */}
      <div className="relative h-9 flex items-center">
        {/* Garis batas tengah */}
        <div
          className="absolute left-1/2 top-1 bottom-1 w-0.5 -translate-x-1/2 bg-[var(--color-control-border)]/50 z-0"
          aria-hidden="true"
        />

        {/* Batang tali */}
        <div className="w-full h-3 rounded-[200px] bg-[var(--color-paper-white)] border border-[var(--color-mist-border)] overflow-hidden relative">
          <motion.div
            animate={{ width: `${leftPercent}%` }}
            transition={
              prefersReducedMotion
                ? { duration: 0.05 }
                : { type: 'spring', stiffness: 260, damping: 24 }
            }
            className="h-full bg-[var(--color-iris-bolt)]/25"
          />
        </div>

        {/* Simpul Penanda Tarik Tambang */}
        <motion.div
          animate={{ left: `${leftPercent}%` }}
          transition={
            prefersReducedMotion
              ? { duration: 0.05 }
              : { type: 'spring', stiffness: 260, damping: 22 }
          }
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-[200px] bg-[var(--color-iris-bolt)] border-2 border-white shadow-[var(--shadow-md)] flex items-center justify-center z-10"
          aria-label={`Posisi tali: ${clamped < 0 ? 'condong ke ' + (host?.name || 'Host') : clamped > 0 ? 'condong ke ' + (guest?.name || 'Guest') : 'seimbang'}`}
        >
          <span className="w-2 h-2 rounded-full bg-white" />
        </motion.div>
      </div>

      <p className="text-[11px] text-center text-[var(--color-slate-veil)]">
        {clamped < -8
          ? `Tali ditarik kuat ke arah ${host?.name || 'Host'}!`
          : clamped > 8
            ? `Tali ditarik kuat ke arah ${guest?.name || 'Guest'}!`
            : 'Posisi seimbang! Jawab benar lebih cepat untuk menarik tali.'}
      </p>
    </div>
  );
}

export default function DuelMode({ user, onBack }) {
  const { prefersReducedMotion } = useSmoothScroll();
  const [lobbyTab, setLobbyTab] = useState('create'); // 'create' | 'join'
  const [playerName, setPlayerName] = useState(user?.nama || '');
  const [joinCode, setJoinCode] = useState('');
  const [topic, setTopic] = useState('speedMath');
  const [count, setCount] = useState(10);

  const [room, setRoom] = useState(null);
  const [role, setRole] = useState(null); // 'host' | 'guest'
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [localDone, setLocalDone] = useState(false);

  const inputRef = useRef(null);
  const qStartRef = useRef(Date.now());
  const timerRef = useRef(null);

  // Polling real-time status room & posisi tarik tambang tiap 1 detik
  useEffect(() => {
    if (!room?.code || room.status === 'finished') return undefined;
    const poll = setInterval(() => {
      fetchDuelRoom(room.code)
        .then((res) => {
          if (res.room) setRoom(res.room);
        })
        .catch(() => {});
    }, 1000);
    return () => clearInterval(poll);
  }, [room?.code, room?.status]);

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

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = buildDuelQuestions(topic, count);
      const res = await createDuelRoom({
        hostName: playerName.trim() || 'Pemain 1',
        topic,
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
    if (!currentQ || feedback || localDone) return;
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
      message: isCorrect ? 'Benar! Tarik tali!' : `Salah. Kunci: ${correctDisplay}`,
    });

    // Kirim ke server agar posisi tarik tambang lawan ikut bergerak real-time
    submitDuelAnswer(room.code, {
      role,
      isCorrect,
      timeMs,
      finished: isLast,
    })
      .then((res) => {
        if (res.room) setRoom(res.room);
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
    }, isCorrect ? 550 : 1000);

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
  };

  const winnerText = (() => {
    if (!room) return '';
    if (room.host.score > room.guest.score) return `${room.host.name} Menang!`;
    if (room.guest.score > room.host.score) return `${room.guest.name} Menang!`;
    if (room.host.totalTimeMs < room.guest.totalTimeMs) return `${room.host.name} Menang (Lebih Cepat)!`;
    if (room.guest.totalTimeMs < room.host.totalTimeMs) return `${room.guest.name} Menang (Lebih Cepat)!`;
    return 'Hasil Seri!';
  })();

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
      </div>

      {/* LOBBY: Buat Room atau Gabung Room */}
      {!room && (
        <section className="qz-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[var(--color-slate-veil)]">
              Bagikan kode room ke temanmu untuk tanding tarik tambang secara langsung.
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
                  Namamu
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

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--color-ink-charcoal)]">
                    Jumlah Soal
                  </span>
                  <div className="flex gap-2">
                    {[10, 15].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setCount(n)}
                        className={`min-h-[40px] px-4 text-xs sm:text-sm ${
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
                  Namamu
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
      )}

      {/* WAITING ROOM: Share Kode ke Teman */}
      {room && room.status === 'waiting' && (
        <section className="qz-card p-6 sm:p-8 text-center space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[var(--color-ink-charcoal)]">
              Menunggu Lawan Bergabung...
            </h2>
            <p className="text-sm text-[var(--color-slate-veil)]">
              Bagikan kode di bawah ini ke temanmu. Pertandingan otomatis dimulai begitu lawan masuk.
            </p>
          </div>

          <div className="py-5 px-6 rounded-[12px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] inline-block">
            <p className="font-math text-4xl sm:text-5xl font-bold tracking-[0.2em] text-[var(--color-iris-bolt)]">
              {room.code}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyCode}
              className="qz-btn-pill min-h-[42px] px-6 text-sm"
            >
              {copied ? 'Kode Tersalin!' : 'Salin Kode Room'}
            </button>
            <button
              type="button"
              onClick={resetToLobby}
              className="qz-btn-utility min-h-[42px] px-5 text-sm"
            >
              Batal
            </button>
          </div>
        </section>
      )}

      {/* PLAYING: Arena Tarik Tambang + Soal */}
      {room && room.status === 'playing' && (
        <div className="space-y-4">
          <TugOfWarBar
            host={room.host}
            guest={room.guest}
            tugPosition={room.tugPosition}
            role={role}
            prefersReducedMotion={prefersReducedMotion}
          />

          {localDone ? (
            <section className="qz-card p-6 text-center space-y-2">
              <h2 className="text-lg font-bold text-[var(--color-ink-charcoal)]">
                Kamu sudah menyelesaikan semua soal!
              </h2>
              <p className="text-sm text-[var(--color-slate-veil)]">
                Menunggu lawan menyelesaikan sisa soalnya... Pantau pergerakan tali di atas secara langsung.
              </p>
            </section>
          ) : currentQ ? (
            <section className="qz-card p-6 space-y-5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="font-semibold text-[var(--color-slate-veil)]">
                  Room <strong className="font-math text-[var(--color-ink-charcoal)]">{room.code}</strong>
                </span>
                <span className="font-math font-semibold text-[var(--color-iris-bolt)]">
                  Soal {index + 1} / {room.questions.length}
                </span>
              </div>

              <div className="py-7 px-4 rounded-[8px] bg-[var(--color-lilac-wash)] text-center space-y-1">
                {currentQ.kind === 'fraction' && (
                  <p className="text-xs font-semibold text-[var(--color-slate-veil)]">
                    {currentQ.prompt}
                  </p>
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
          ) : null}
        </div>
      )}

      {/* FINISHED: Hasil Akhir Tarik Tambang */}
      {room && room.status === 'finished' && (
        <section className="qz-card p-6 space-y-5">
          <TugOfWarBar
            host={room.host}
            guest={room.guest}
            tugPosition={room.tugPosition}
            role={role}
            prefersReducedMotion={prefersReducedMotion}
          />

          <div className="p-4 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] text-center">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--color-iris-bolt)]">
              {winnerText}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3 font-math">
            {[room.host, room.guest].map((p, idx) => {
              const acc = room.questionCount ? Math.round((p.correct / room.questionCount) * 100) : 0;
              const sec = (p.totalTimeMs / 1000).toFixed(1);
              return (
                <div
                  key={idx}
                  className="p-4 rounded-[8px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] space-y-1"
                >
                  <p className="font-sans text-xs font-semibold text-[var(--color-slate-veil)] truncate">
                    {p.name}
                  </p>
                  <p className="text-3xl font-bold text-[var(--color-ink-charcoal)]">{p.score}</p>
                  <p className="font-sans text-xs text-[var(--color-deep-indigo)]">
                    Benar {p.correct}/{room.questionCount} ({acc}%) · {sec}s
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
              <span>Duel Lagi (Room Baru)</span>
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
