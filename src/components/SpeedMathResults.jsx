import { useState } from 'react';
import {
  formatTime,
  getQuestionStrategyExplanation,
  SPEED_MATH_CORRECT_POINTS,
  SPEED_MATH_WRONG_PENALTY,
} from '../data/mathData';
import { IconCheck, IconClock, IconClose } from './Icons';

const TARGET_RESPONSE_MS = 4500;
const decimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const seconds = (ms) => decimal.format(ms / 1000);
const panel = 'rounded-xl border border-[var(--color-mist-border)] p-3 sm:p-4';
const heading = 'text-base font-bold text-[var(--color-ink-charcoal)]';
const label = 'text-xs leading-snug text-[var(--color-slate-veil)]';
const correctTone = 'bg-[var(--color-correct-bg)] text-[var(--color-correct)]';
const wrongTone = 'bg-[var(--color-wrong-bg)] text-[var(--color-wrong)]';
const slowTone = 'bg-amber-100 text-amber-900';


function errorLabel(item) {
  if (item.errorType === 'near_miss') return 'Selisih 1–2 angka · kemungkinan salah hitung atau salah ketik';
  if (item.errorType === 'rushed') return 'Respons sangat cepat · coba cek ulang sebelum mengirim';
  if (item.op === 'mul') {
    const basic = Math.max(Math.abs(item.numA), Math.abs(item.numB)) <= 10;
    return basic ? 'Perlu cek fakta dasar atau tanda hasil' : 'Perlu cek langkah dekomposisi atau tanda hasil';
  }
  return 'Perlu cek langkah hitung';
}

function getFactFocus(items, slowIndices) {
  const facts = new Map();
  for (const item of items) {
    if (item.op !== 'mul') continue;
    const [a, b] = [item.numA, item.numB].sort((left, right) => left - right);
    const label = `${a} × ${b < 0 ? `(${b})` : b}`;
    const fact = facts.get(label) ?? { label, count: 0, wrong: 0, slow: 0, totalMs: 0 };
    fact.count += 1;
    fact.wrong += Number(!item.isCorrect);
    fact.slow += Number(slowIndices.has(item.index));
    fact.totalMs += item.timeTakenMs;
    facts.set(label, fact);
  }
  return [...facts.values()]
    .filter((fact) => fact.wrong || fact.slow)
    .sort((a, b) => b.wrong - a.wrong || b.totalMs / b.count - a.totalMs / a.count);
}

function SessionMultiplicationHeatmap({ items, selectedIndex, onSelectIndex }) {
  const mulItems = items.filter(
    (it) =>
      it.op === 'mul' &&
      Number(it.numA) >= 1 &&
      Number(it.numA) <= 12 &&
      Number(it.numB) >= 1 &&
      Number(it.numB) <= 12
  );
  if (mulItems.length === 0) return null;

  const maxNum = mulItems.some((it) => Math.max(it.numA, it.numB) > 10) ? 12 : 10;
  const nums = Array.from({ length: maxNum }, (_, i) => i + 1);

  const cellMap = new Map();
  for (const it of mulItems) {
    const lo = Math.min(it.numA, it.numB);
    const hi = Math.max(it.numA, it.numB);
    const key = `${lo}x${hi}`;
    const prev = cellMap.get(key) || { total: 0, correct: 0, totalMs: 0, lastIndex: it.index };
    prev.total += 1;
    prev.correct += it.isCorrect ? 1 : 0;
    prev.totalMs += Number(it.timeTakenMs) || 0;
    prev.lastIndex = it.index;
    cellMap.set(key, prev);
  }

  const getStyle = (cell) => {
    if (!cell) return { backgroundColor: '#e2e6ef', color: '#586380' };
    const acc = Math.round((cell.correct / cell.total) * 100);
    const avgMs = cell.totalMs / cell.total;
    if (acc < 50) return { backgroundColor: '#e37c73', color: '#3b1210' };
    if (acc < 100) return { backgroundColor: '#efb066', color: '#3f2408' };
    if (avgMs <= 2500) return { backgroundColor: '#4ea677', color: '#14291e' };
    if (avgMs <= 4500) return { backgroundColor: '#9fd392', color: '#1d3318' };
    return { backgroundColor: '#ebd377', color: '#3b3210' };
  };

  return (
    <section className={`${panel} space-y-2.5`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className={heading}>Heatmap Perkalian Sesi Ini (1–{maxNum})</h3>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--color-slate-veil)]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[2px] inline-block" style={{ backgroundColor: '#4ea677' }} />
            Cepat
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[2px] inline-block" style={{ backgroundColor: '#ebd377' }} />
            Lambat
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-[2px] inline-block" style={{ backgroundColor: '#e37c73' }} />
            Salah
          </span>
        </div>
      </div>

      <div className="overflow-x-auto -mx-3 px-3">
        <div
          className="grid gap-1 font-math min-w-[380px]"
          style={{ gridTemplateColumns: `24px repeat(${maxNum}, minmax(26px, 1fr))` }}
        >
          <div className="h-6 flex items-center justify-center text-[11px] font-bold text-[var(--color-slate-veil)]">×</div>
          {nums.map((c) => (
            <div key={`hc-${c}`} className="h-6 flex items-center justify-center text-[11px] font-bold text-[var(--color-slate-veil)]">
              {c}
            </div>
          ))}
          {nums.map((r) => (
            <div key={`hr-${r}`} className="contents">
              <div className="h-7 flex items-center justify-center text-[11px] font-bold text-[var(--color-slate-veil)]">
                {r}
              </div>
              {nums.map((c) => {
                const key = `${Math.min(r, c)}x${Math.max(r, c)}`;
                const cell = cellMap.get(key);
                const acc = cell ? Math.round((cell.correct / cell.total) * 100) : null;
                const isSelected = cell && cell.lastIndex === selectedIndex;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    disabled={!cell}
                    onClick={() => cell && onSelectIndex(cell.lastIndex)}
                    style={getStyle(cell)}
                    title={cell ? `${r} × ${c} = ${r * c} | ${cell.correct}/${cell.total} benar` : `${r} × ${c}`}
                    className={`h-7 rounded-[4px] text-[11px] font-bold flex items-center justify-center ${
                      isSelected ? 'ring-2 ring-[var(--color-iris-bolt)] z-10' : ''
                    }`}
                  >
                    {acc !== null ? acc : '–'}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function SpeedMathResults({ summary }) {
  const { score, totalTime, targetScore, details } = summary;
  const [selectedIndex, setSelectedIndex] = useState(() => Math.max(0, details.findIndex((item) => !item.isCorrect)));
  const items = details.map((item, index) => ({ ...item, index }));
  const selected = items[selectedIndex];
  const correctCount = items.filter((item) => item.isCorrect).length;
  const points = correctCount * SPEED_MATH_CORRECT_POINTS;
  const averageMs = items.length ? items.reduce((sum, item) => sum + item.timeTakenMs, 0) / items.length : null;
  const differenceMs = averageMs === null ? null : Math.round((averageMs - TARGET_RESPONSE_MS) / 100) * 100;
  const slowItems = items
    .filter((item) => item.isCorrect && item.timeTakenMs >= averageMs * 1.5 && item.timeTakenMs > averageMs)
    .sort((a, b) => b.timeTakenMs - a.timeTakenMs);
  const slowIndices = new Set(slowItems.map((item) => item.index));
  const facts = getFactFocus(items, slowIndices);

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <div className={`${panel} border-transparent bg-[var(--color-lilac-wash)]`}>
          <dt className={label}>Skor akhir</dt>
          <dd className="font-math text-3xl font-bold text-[var(--color-iris-bolt)]">{score}</dd>
        </div>
        <div className={panel}>
          <dt className={label}>Jawaban benar</dt>
          <dd className="flex flex-wrap items-baseline gap-x-2 font-math font-bold">
            <span className="text-2xl">{correctCount} / {items.length}</span>
            <span className="text-sm text-[var(--color-slate-veil)]">
              {items.length ? `${decimal.format(100 * correctCount / items.length)}%` : '—'}
            </span>
          </dd>
        </div>
        <div className={panel}>
          <dt className={label}>Total waktu ujian</dt>
          <dd className="font-math text-2xl font-bold tabular-nums">{formatTime(totalTime)}</dd>
        </div>
        <div className={panel}>
          <dt className={label}>Rata-rata waktu jawab</dt>
          <dd className="font-math text-2xl font-bold tabular-nums">
            {averageMs === null ? '—' : <>{seconds(averageMs)} <span className={label}>detik/soal</span></>}
          </dd>
        </div>
      </dl>

      {differenceMs !== null && (
        <p className="flex items-center gap-2 text-xs text-[var(--color-slate-veil)]">
          <IconClock className="size-4 shrink-0" />
          <span>{differenceMs === 0 ? 'Setara dengan target' : `${seconds(Math.abs(differenceMs))} detik ${differenceMs < 0 ? 'lebih cepat' : 'lebih lambat'} dari target`}
          {' '}({seconds(TARGET_RESPONSE_MS)} detik/soal).</span>
        </p>
      )}

      <details className={`${panel} bg-[var(--color-chalk-canvas)]`}>
        <summary className="cursor-pointer text-sm font-semibold">Rincian skor</summary>
        <p className="mt-2 text-sm">
          {correctCount} benar × {SPEED_MATH_CORRECT_POINTS} = {points} poin · Penalti terpakai {points - score} poin
        </p>
        <p className={label}>Setiap jawaban salah mengurangi hingga {SPEED_MATH_WRONG_PENALTY} poin. Skor terendah 0.</p>
      </details>
      {targetScore > 0 && (
        <p className="text-sm font-semibold">
          {score >= targetScore ? `Target skor ${targetScore} tercapai!` : `Target skor ${targetScore} belum tercapai.`}
        </p>
      )}

      {selected ? (
        <section className={`${panel} space-y-3`}>
          <h3 className={heading}>Periksa jawaban</h3>
          <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${correctTone}`}>
                  <IconCheck className="size-3" /> {correctCount} benar
                </span>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${wrongTone}`}>
                  <IconClose className="size-3" /> {items.length - correctCount} salah
                </span>
                {slowItems.length > 0 && (
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 ${slowTone}`} title="Waktu jawab minimal 1,5× rata-rata sesi">
                    <IconClock className="size-3" /> {slowItems.length} lambat
                  </span>
                )}
              </div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(44px,1fr))] gap-2" role="group" aria-label="Pilih butir soal">
                {items.map((item) => {
                  const slow = slowIndices.has(item.index);
                  const active = selectedIndex === item.index;
                  return (
                    <button
                      key={item.index}
                      type="button"
                      aria-label={`Soal ${item.index + 1}, ${item.isCorrect ? 'benar' : 'salah'}${slow ? ', waktu jawab lebih lama' : ''}`}
                      aria-pressed={active}
                      onClick={() => setSelectedIndex(item.index)}
                      className={`relative min-h-11 rounded-lg border border-current/20 px-1 font-math text-sm font-bold hover:border-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-iris-bolt)] ${active ? 'ring-2 ring-[var(--color-iris-bolt)] ring-offset-1' : ''} ${item.isCorrect ? correctTone : wrongTone}`}
                    >
                      {item.index + 1}
                      {slow && (
                        <span aria-hidden="true" className={`absolute -right-1 -top-1 rounded-full p-0.5 ${slowTone}`}>
                          <IconClock className="size-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              {slowItems.length > 0 && <p className={label}>Lambat berarti waktu jawab minimal 1,5× rata-rata sesi.</p>}
            </div>

            <div aria-live="polite" className="space-y-3 self-start rounded-xl border border-[var(--color-mist-border)] bg-[var(--color-chalk-canvas)] p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[var(--color-lilac-wash)] px-2 py-1 text-xs font-bold text-[var(--color-iris-bolt)]">Soal {selected.index + 1}</span>
                <h4 className="font-math text-2xl font-bold">{selected.question}</h4>
              </div>
              <dl className="grid grid-cols-3 gap-2 border-y border-[var(--color-mist-border)] py-3">
                <div>
                  <dt className={label}>Jawabanmu</dt>
                  <dd className={`font-math text-lg font-bold ${selected.isCorrect ? 'text-[var(--color-correct)]' : 'text-[var(--color-wrong)]'}`}>{selected.userAnswer}</dd>
                </div>
                <div><dt className={label}>Kunci</dt><dd className="font-math text-lg font-bold">{selected.correctAnswer}</dd></div>
                <div><dt className={label}>Waktu respons</dt><dd className="font-math text-lg font-bold tabular-nums">{seconds(selected.timeTakenMs)} <span className="text-xs">detik</span></dd></div>
              </dl>
              {!selected.isCorrect && <p className="rounded-md bg-[var(--color-wrong-bg)] px-2.5 py-2 text-sm text-[var(--color-wrong)]">{errorLabel(selected)}</p>}
              <div className="space-y-1">
                <h5 className="text-xs font-bold text-[var(--color-iris-bolt)]">Cara cepat</h5>
                <p className="text-sm leading-relaxed">{getQuestionStrategyExplanation(selected)}</p>
              </div>
            </div>
          </div>
        </section>
      ) : <p className="text-sm text-[var(--color-slate-veil)]">Belum ada soal yang dijawab dalam sesi ini.</p>}

      {(slowItems.length > 0 || facts.length > 0) && (
        <div className={`grid gap-3 ${slowItems.length > 0 && facts.length > 0 ? 'sm:grid-cols-2' : ''}`}>
          {slowItems.length > 0 && (
            <section className={`${panel} space-y-2`}>
              <h3 className={heading}>Jawaban benar paling lambat</h3>
              <ul className="divide-y divide-[var(--color-mist-border)]">
                {slowItems.slice(0, 3).map((item) => (
                  <li key={item.index} className="flex flex-wrap items-center justify-between gap-x-2 py-2 text-sm">
                    <span className="font-math font-semibold"><span className={label}>#{item.index + 1} · </span>{item.question} {item.correctAnswer}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${slowTone}`}>{seconds(item.timeTakenMs)} detik</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {facts.length > 0 && (
            <section className={`${panel} space-y-2`}>
              <h3 className={heading}>Fakta perkalian untuk dilatih</h3>
              <ul className="divide-y divide-[var(--color-mist-border)]">
                {facts.map((fact) => (
                  <li key={fact.label} className="space-y-1.5 py-2">
                    <div className="flex flex-wrap items-center justify-between gap-x-2">
                      <strong className="font-math text-sm">{fact.label}</strong>
                      <span className={label}>Rata-rata {seconds(fact.totalMs / fact.count)} detik</span>
                    </div>
                    <div className="flex flex-wrap gap-1 text-xs font-semibold">
                      <span className={`rounded-full px-2 py-0.5 ${fact.wrong ? wrongTone : 'bg-[var(--color-chalk-canvas)] text-[var(--color-slate-veil)]'}`}>{fact.wrong}/{fact.count} salah</span>
                      {fact.slow > 0 && <span className={`rounded-full px-2 py-0.5 ${slowTone}`}>{fact.slow} lambat</span>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      <SessionMultiplicationHeatmap
        items={items}
        selectedIndex={selectedIndex}
        onSelectIndex={setSelectedIndex}
      />
    </div>
  );
}
