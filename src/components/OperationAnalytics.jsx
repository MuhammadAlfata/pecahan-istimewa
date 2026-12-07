import { useMemo, useState } from 'react';
import { DENOMINATORS, FRACTIONS } from '../data/mathData';

const OP_META = {
  add: { label: '+ Penjumlahan', short: 'Tambah' },
  sub: { label: '− Pengurangan', short: 'Kurang' },
  mul: { label: '× Perkalian', short: 'Kali' },
  div: { label: '÷ Pembagian', short: 'Bagi' },
  fractions: { label: 'Pecahan Istimewa', short: 'Pecahan' },
  specialNumbers: { label: 'Bilangan Khusus', short: 'Bil. Khusus' },
};

function getHeatTone(cell, slowSecThreshold = 4.5) {
  if (!cell || cell.total === 0) {
    return 'bg-[var(--color-chalk-canvas)] border-[var(--color-mist-border)] text-[var(--color-slate-veil)]';
  }
  const acc = Math.round((cell.correct / cell.total) * 100);
  const avgSec = cell.totalTime / cell.total / 1000;
  if (acc < 70) {
    return 'bg-[var(--color-wrong-bg)] border-[var(--color-wrong)] text-[var(--color-wrong)] font-bold';
  }
  if (avgSec > slowSecThreshold) {
    return 'bg-[var(--color-lilac-wash)] border-[var(--color-iris-bolt)] text-[var(--color-iris-bolt)] font-bold';
  }
  return 'bg-[var(--color-correct-bg)] border-[var(--color-correct)] text-[var(--color-correct)] font-bold';
}

function parseOperands(q) {
  let a = q.numA;
  let b = q.numB;
  if (a === undefined || a === null || b === undefined || b === null) {
    const m = String(q.question || '').match(/(-?\d+)\s*[+\-−×*x÷/]\s*\(?(-?\d+)\)?/i);
    if (m) {
      a = parseInt(m[1], 10);
      b = parseInt(m[2], 10);
    }
  }
  return { a: Number(a), b: Number(b) };
}

function classifyAddSubRow(a, b) {
  const ma = Math.abs(a || 0);
  const mb = Math.abs(b || 0);
  const big = Math.max(ma, mb);
  const small = Math.min(ma, mb);
  if (big < 10) return 'sat-sat';
  if (big < 100 && small < 10) return 'pul-sat';
  if (big < 100) return 'pul-pul';
  if (small < 100) return 'rat-pul';
  return 'rat-rat';
}

function detectCarryOrBorrow(op, a, b, fallback) {
  if (typeof fallback === 'boolean') return fallback;
  const ma = Math.abs(a || 0);
  const mb = Math.abs(b || 0);
  if (op === 'add') {
    return (ma % 10) + (mb % 10) >= 10 || Math.floor((ma % 100) / 10) + Math.floor((mb % 100) / 10) >= 10;
  }
  if (op === 'sub') {
    return (ma % 10) < (mb % 10) || Math.floor((ma % 100) / 10) < Math.floor((mb % 100) / 10);
  }
  return false;
}

function detectFractionFromQuestion(q) {
  const hay = `${q.question || ''} ${q.correctAnswer || ''}`;
  for (const f of FRACTIONS) {
    if (hay.includes(f.fraction)) return f.fraction;
  }
  for (const f of FRACTIONS) {
    if (hay.includes(f.decimalDisplay) || hay.includes(f.percentDisplay)) return f.fraction;
  }
  return null;
}

function detectFractionDirection(q) {
  const text = String(q.question || '').toLowerCase();
  if (text.includes('desimal') && text.includes('pecahan')) {
    return text.indexOf('desimal') < text.indexOf('pecahan') ? 'decToFrac' : 'fracToDec';
  }
  if (text.includes('persen') && text.includes('pecahan')) {
    return text.indexOf('persen') < text.indexOf('pecahan') ? 'pctToFrac' : 'fracToPct';
  }
  if (String(q.correctAnswer || '').includes('/')) {
    return String(q.question || '').includes('%') ? 'pctToFrac' : 'decToFrac';
  }
  return String(q.correctAnswer || '').includes('%') ? 'fracToPct' : 'fracToDec';
}

function HeatmapLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--color-slate-veil)]">
      <span className="inline-flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--color-correct-bg)] border border-[var(--color-correct)]" />
        Lancar
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)]" />
        Lambat
      </span>
      <span className="inline-flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[var(--color-wrong-bg)] border border-[var(--color-wrong)]" />
        Sering Salah
      </span>
    </div>
  );
}

export function OperationHeatmapPanel({ opFilter, allQuestions, unfilteredQuestions, onSelectOpFilter }) {
  const [selectedDetail, setSelectedDetail] = useState(null);

  // Ringkasan semua operasi (untuk opFilter === 'all')
  const overviewByOp = useMemo(() => {
    const map = {
      add: { total: 0, correct: 0, totalTime: 0 },
      sub: { total: 0, correct: 0, totalTime: 0 },
      mul: { total: 0, correct: 0, totalTime: 0 },
      div: { total: 0, correct: 0, totalTime: 0 },
      fractions: { total: 0, correct: 0, totalTime: 0 },
      specialNumbers: { total: 0, correct: 0, totalTime: 0 },
    };
    unfilteredQuestions.forEach((q) => {
      if (q.op && map[q.op]) {
        map[q.op].total += 1;
        if (q.isCorrect) map[q.op].correct += 1;
        map[q.op].totalTime += Number(q.timeTakenMs) || 3000;
      }
    });
    return map;
  }, [unfilteredQuestions]);

  // Matriks Perkalian 2-9
  const mulGrid = useMemo(() => {
    const table = {};
    for (let r = 2; r <= 9; r++) {
      table[r] = {};
      for (let c = 2; c <= 9; c++) {
        table[r][c] = { total: 0, correct: 0, totalTime: 0 };
      }
    }
    allQuestions.forEach((q) => {
      if (q.op !== 'mul') return;
      const { a, b } = parseOperands(q);
      if (a >= 2 && a <= 9 && b >= 2 && b <= 9) {
        const row = Math.min(a, b);
        const col = Math.max(a, b);
        table[row][col].total += 1;
        if (q.isCorrect) table[row][col].correct += 1;
        table[row][col].totalTime += Number(q.timeTakenMs) || 3000;
      }
    });
    return table;
  }, [allQuestions]);

  // Heatmap Penjumlahan / Pengurangan (Baris: Nilai Tempat, Kolom: Tanpa Simpan/Pinjam vs Simpan/Pinjam)
  const addSubGrid = useMemo(() => {
    const rows = [
      { id: 'sat-sat', label: opFilter === 'sub' ? 'Satuan − Satuan' : 'Satuan + Satuan' },
      { id: 'pul-sat', label: opFilter === 'sub' ? 'Puluhan − Satuan' : 'Puluhan + Satuan' },
      { id: 'pul-pul', label: opFilter === 'sub' ? 'Puluhan − Puluhan' : 'Puluhan + Puluhan' },
      { id: 'rat-pul', label: opFilter === 'sub' ? 'Ratusan − Puluhan' : 'Ratusan + Puluhan' },
      { id: 'rat-rat', label: opFilter === 'sub' ? 'Ratusan − Ratusan' : 'Ratusan + Ratusan' },
    ];
    const map = {};
    rows.forEach((r) => {
      map[r.id] = {
        plain: { total: 0, correct: 0, totalTime: 0 },
        carry: { total: 0, correct: 0, totalTime: 0 },
      };
    });
    allQuestions.forEach((q) => {
      if (q.op !== opFilter) return;
      const { a, b } = parseOperands(q);
      const rowKey = classifyAddSubRow(a, b);
      const isCarry = detectCarryOrBorrow(q.op, a, b, q.hasCarryOrBorrow);
      const cell = map[rowKey][isCarry ? 'carry' : 'plain'];
      cell.total += 1;
      if (q.isCorrect) cell.correct += 1;
      cell.totalTime += Number(q.timeTakenMs) || 3000;
    });
    return { rows, map };
  }, [allQuestions, opFilter]);

  // Heatmap Pembagian (÷2 sampai ÷10+)
  const divGrid = useMemo(() => {
    const keys = [2, 3, 4, 5, 6, 7, 8, 9, 10];
    const map = {};
    keys.forEach((k) => {
      map[k] = { total: 0, correct: 0, totalTime: 0 };
    });
    allQuestions.forEach((q) => {
      if (q.op !== 'div') return;
      let divisor = q.numB;
      if (!divisor) {
        const mDiv = String(q.question || '').match(/dibagi\s+(\d+)/i);
        if (mDiv) divisor = parseInt(mDiv[1], 10);
        else {
          const { b } = parseOperands(q);
          divisor = b;
        }
      }
      const absD = Math.abs(Number(divisor) || 0);
      if (absD >= 2) {
        const bucket = absD >= 10 ? 10 : absD;
        map[bucket].total += 1;
        if (q.isCorrect) map[bucket].correct += 1;
        map[bucket].totalTime += Number(q.timeTakenMs) || 3000;
      }
    });
    return { keys, map };
  }, [allQuestions]);

  // Heatmap Pecahan Istimewa (Per Penyebut & Per Arah Konversi)
  const fractionHeat = useMemo(() => {
    const byFrac = {};
    FRACTIONS.forEach((f) => {
      byFrac[f.fraction] = { total: 0, correct: 0, totalTime: 0 };
    });
    const byDir = {
      fracToDec: { label: 'Pecahan -> Desimal', total: 0, correct: 0, totalTime: 0 },
      fracToPct: { label: 'Pecahan -> Persen', total: 0, correct: 0, totalTime: 0 },
      decToFrac: { label: 'Desimal -> Pecahan', total: 0, correct: 0, totalTime: 0 },
      pctToFrac: { label: 'Persen -> Pecahan', total: 0, correct: 0, totalTime: 0 },
    };
    allQuestions.forEach((q) => {
      if (q.op !== 'fractions') return;
      const frac = detectFractionFromQuestion(q);
      if (frac && byFrac[frac]) {
        byFrac[frac].total += 1;
        if (q.isCorrect) byFrac[frac].correct += 1;
        byFrac[frac].totalTime += Number(q.timeTakenMs) || 3000;
      }
      const dir = detectFractionDirection(q);
      if (byDir[dir]) {
        byDir[dir].total += 1;
        if (q.isCorrect) byDir[dir].correct += 1;
        byDir[dir].totalTime += Number(q.timeTakenMs) || 3000;
      }
    });
    return { byFrac, byDir };
  }, [allQuestions]);

  const titles = {
    all: 'Peta Heatmap Semua Operasi (Klik untuk Detail)',
    add: 'Heatmap Pola Penjumlahan (Nilai Tempat × Menyimpan)',
    sub: 'Heatmap Pola Pengurangan (Nilai Tempat × Meminjam)',
    mul: 'Heatmap Fakta Dasar Perkalian (2–9)',
    div: 'Heatmap Pembagian per Pembagi (÷2 sampai ÷10+)',
    fractions: 'Heatmap Pecahan Istimewa (Per Penyebut & Konversi)',
    specialNumbers: 'Heatmap Bilangan Khusus TIU CPNS (Per Kategori)',
  };

  return (
    <section className="qz-card p-5 space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-mist-border)] pb-2.5">
        <h2 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
          {titles[opFilter] || titles.all}
        </h2>
        <HeatmapLegend />
      </div>

      {/* 1. Semua Operasi */}
      {opFilter === 'all' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {Object.entries(OP_META).map(([key, meta]) => {
            const cell = overviewByOp[key];
            const acc = cell.total ? Math.round((cell.correct / cell.total) * 100) : null;
            const avgSec = cell.total ? (cell.totalTime / cell.total / 1000).toFixed(1) : '-';
            const wrong = cell.total - cell.correct;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedDetail(null);
                  onSelectOpFilter(key);
                }}
                className={`p-3 rounded-[8px] border text-left transition-transform active:scale-95 space-y-1 ${getHeatTone(cell)}`}
              >
                <span className="block text-xs font-semibold truncate">{meta.label}</span>
                <p className="font-math text-xl font-bold">{acc !== null ? `${acc}%` : '-'}</p>
                <span className="block text-[10px] opacity-85">
                  {cell.total} soal · {wrong} salah · {avgSec}s
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 2. Penjumlahan & Pengurangan */}
      {(opFilter === 'add' || opFilter === 'sub') && (
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-left border-collapse text-xs min-w-[360px]">
            <thead>
              <tr className="text-[var(--color-slate-veil)] border-b border-[var(--color-mist-border)]">
                <th className="py-2 pr-3 font-semibold">Pola Nilai Tempat</th>
                <th className="py-2 px-2 text-center font-semibold">
                  {opFilter === 'sub' ? 'Tanpa Meminjam' : 'Tanpa Menyimpan'}
                </th>
                <th className="py-2 pl-2 text-center font-semibold">
                  {opFilter === 'sub' ? 'Meminjam' : 'Menyimpan'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-mist-border)]">
              {addSubGrid.rows.map((r) => {
                const plain = addSubGrid.map[r.id].plain;
                const carry = addSubGrid.map[r.id].carry;
                return (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-semibold text-[var(--color-ink-charcoal)]">
                      {r.label}
                    </td>
                    {[
                      { key: 'plain', data: plain, tag: opFilter === 'sub' ? 'Tanpa Meminjam' : 'Tanpa Menyimpan' },
                      { key: 'carry', data: carry, tag: opFilter === 'sub' ? 'Meminjam' : 'Menyimpan' },
                    ].map((col) => {
                      const acc = col.data.total ? Math.round((col.data.correct / col.data.total) * 100) : null;
                      const avgSec = col.data.total ? (col.data.totalTime / col.data.total / 1000).toFixed(1) : '-';
                      return (
                        <td key={col.key} className="py-1.5 px-1.5">
                          <button
                            type="button"
                            disabled={col.data.total === 0}
                            onClick={() =>
                              setSelectedDetail({
                                title: `${r.label} (${col.tag})`,
                                cell: col.data,
                              })
                            }
                            className={`w-full py-2 px-2 rounded-[6px] border text-center font-math transition-transform active:scale-95 ${getHeatTone(col.data)}`}
                          >
                            <div>{acc !== null ? `${acc}%` : '-'}</div>
                            <div className="text-[10px] font-sans opacity-80">
                              {col.data.total ? `${col.data.total} soal · ${avgSec}s` : 'Belum ada'}
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Perkalian (Matriks 2-9) */}
      {opFilter === 'mul' && (
        <div className="overflow-x-auto -mx-5 px-5">
          <table className="w-full text-center border-collapse text-xs font-math min-w-[380px]">
            <thead>
              <tr className="text-[var(--color-slate-veil)]">
                <th className="p-1">×</th>
                {[2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                  <th key={c} className="p-1 font-bold">{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[2, 3, 4, 5, 6, 7, 8, 9].map((r) => (
                <tr key={r}>
                  <td className="p-1 font-bold text-[var(--color-slate-veil)]">{r}</td>
                  {[2, 3, 4, 5, 6, 7, 8, 9].map((c) => {
                    if (r > c) {
                      return (
                        <td key={c} className="p-1 text-[var(--color-fog-mist)] opacity-30 text-[10px]">
                          {r * c}
                        </td>
                      );
                    }
                    const cell = mulGrid[r][c];
                    return (
                      <td key={c} className="p-1">
                        <button
                          type="button"
                          disabled={cell.total === 0}
                          onClick={() => setSelectedDetail({ title: `${r} × ${c} = ${r * c}`, cell })}
                          className={`w-full py-1.5 px-1 rounded-[4px] border text-xs transition-transform active:scale-95 ${getHeatTone(cell, 4.0)}`}
                        >
                          {r * c}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 4. Pembagian (÷2 sampai ÷10+) */}
      {opFilter === 'div' && (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 font-math">
          {divGrid.keys.map((k) => {
            const cell = divGrid.map[k];
            const acc = cell.total ? Math.round((cell.correct / cell.total) * 100) : null;
            const avgSec = cell.total ? (cell.totalTime / cell.total / 1000).toFixed(1) : '-';
            const label = k === 10 ? '÷10+' : `÷${k}`;
            return (
              <button
                key={k}
                type="button"
                disabled={cell.total === 0}
                onClick={() => setSelectedDetail({ title: `Pembagian ${label}`, cell })}
                className={`p-2.5 rounded-[6px] border text-center transition-transform active:scale-95 ${getHeatTone(cell)}`}
              >
                <span className="block text-sm font-bold">{label}</span>
                <span className="block text-xs mt-0.5">{acc !== null ? `${acc}%` : '-'}</span>
                <span className="block font-sans text-[10px] opacity-80">
                  {cell.total ? `${cell.total} soal · ${avgSec}s` : 'Belum ada'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 5. Pecahan Istimewa (Per Penyebut + Arah Konversi) */}
      {opFilter === 'fractions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {Object.entries(fractionHeat.byDir).map(([key, item]) => {
              const acc = item.total ? Math.round((item.correct / item.total) * 100) : null;
              return (
                <div
                  key={key}
                  className={`p-2.5 rounded-[6px] border text-xs ${getHeatTone(item, 5.0)}`}
                >
                  <span className="block font-semibold truncate">{item.label}</span>
                  <span className="font-math text-sm font-bold">
                    {acc !== null ? `${acc}%` : '-'}
                  </span>
                  <span className="block text-[10px] opacity-80">{item.total} soal</span>
                </div>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {DENOMINATORS.map((den) => {
              const items = FRACTIONS.filter((f) => f.den === den);
              return (
                <div key={den} className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="text-xs font-semibold text-[var(--color-slate-veil)] sm:w-24 shrink-0">
                    Penyebut {den}
                  </span>
                  <div className="flex flex-wrap gap-1.5 flex-1">
                    {items.map((f) => {
                      const cell = fractionHeat.byFrac[f.fraction];
                      const acc = cell.total ? Math.round((cell.correct / cell.total) * 100) : null;
                      return (
                        <button
                          key={f.fraction}
                          type="button"
                          disabled={cell.total === 0}
                          onClick={() =>
                            setSelectedDetail({
                              title: `Pecahan ${f.fraction} (${f.decimalDisplay} / ${f.percentDisplay})`,
                              cell,
                            })
                          }
                          className={`min-w-[60px] py-1.5 px-2.5 rounded-[6px] border font-math text-xs transition-transform active:scale-95 ${getHeatTone(cell, 5.0)}`}
                        >
                          <div className="font-bold">{f.fraction}</div>
                          <div className="text-[10px] opacity-80">{acc !== null ? `${acc}%` : '-'}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. Bilangan Khusus (4 Kategori TIU CPNS) */}
      {opFilter === 'specialNumbers' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { id: 'prime', label: 'Bilangan Prima' },
            { id: 'parity', label: 'Ganjil & Genap' },
            { id: 'squareCube', label: 'Kuadrat & Kubik' },
            { id: 'sequence', label: 'Deret Khusus' },
          ].map((cat) => {
            const matched = allQuestions.filter((q) => {
              if (q.op !== 'specialNumbers') return false;
              if (q.placeValueLevel === cat.id) return true;
              const t = String(q.question || '').toLowerCase();
              if (cat.id === 'prime') return t.includes('prima');
              if (cat.id === 'parity') return t.includes('paritas');
              if (cat.id === 'squareCube') return t.includes('²') || t.includes('³');
              return t.includes('deret');
            });
            const cell = {
              total: matched.length,
              correct: matched.filter((q) => q.isCorrect).length,
              totalTime: matched.reduce((s, q) => s + (Number(q.timeTakenMs) || 3000), 0),
            };
            const acc = cell.total ? Math.round((cell.correct / cell.total) * 100) : null;
            const avgSec = cell.total ? (cell.totalTime / cell.total / 1000).toFixed(1) : '-';
            return (
              <button
                key={cat.id}
                type="button"
                disabled={cell.total === 0}
                onClick={() => setSelectedDetail({ title: cat.label, cell })}
                className={`p-3 rounded-[8px] border text-left space-y-1 ${getHeatTone(cell, 5.0)}`}
              >
                <span className="block text-xs font-semibold">{cat.label}</span>
                <p className="font-math text-xl font-bold">{acc !== null ? `${acc}%` : '-'}</p>
                <span className="block text-[10px] opacity-80">
                  {cell.total ? `${cell.total} soal · ${avgSec}s` : 'Belum ada'}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Detail sel yang diklik */}
      {selectedDetail && (
        <div className="p-3 rounded-[8px] bg-[var(--color-lilac-wash)] border border-[var(--color-iris-bolt)] text-xs flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-bold text-[var(--color-ink-charcoal)]">{selectedDetail.title}</span>
            <p className="text-[var(--color-deep-indigo)] mt-0.5">
              Dikerjakan {selectedDetail.cell.total} kali · Benar {selectedDetail.cell.correct} · Salah{' '}
              {selectedDetail.cell.total - selectedDetail.cell.correct} · Rata-rata{' '}
              {(selectedDetail.cell.totalTime / selectedDetail.cell.total / 1000).toFixed(1)}s
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedDetail(null)}
            className="qz-btn-utility min-h-[30px] px-2.5 text-[11px]"
          >
            Tutup
          </button>
        </div>
      )}
    </section>
  );
}

// Grafik Tren Akurasi & Skor untuk Semua Operasi
export function OperationTrendChart({ filteredSessions, opFilter }) {
  const points = useMemo(() => {
    const ordered = [...filteredSessions].sort(
      (a, b) => new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()
    );
    const res = [];
    ordered.forEach((s, idx) => {
      const qs = Array.isArray(s.questionsDetail) ? s.questionsDetail : [];
      const matched = qs.filter((q) => {
        if (opFilter === 'all') return true;
        let qOp = q.op;
        if (!qOp) {
          if (s.quizType === 'Bilangan Khusus') qOp = 'specialNumbers';
          else if (s.quizType === 'Tes Kilat' || s.quizType?.toLowerCase().includes('pecahan')) qOp = 'fractions';
          else if (s.quizType === 'Aturan Pembagian') qOp = 'div';
          else if (q.question?.includes('+')) qOp = 'add';
          else if (q.question?.includes('-') || q.question?.includes('−')) qOp = 'sub';
          else if (q.question?.includes('×') || q.question?.includes('*')) qOp = 'mul';
          else if (q.question?.includes('÷') || q.question?.includes('/')) qOp = 'div';
        }
        return qOp === opFilter;
      });
      if (matched.length === 0) return;
      const correct = matched.filter((q) => q.isCorrect).length;
      const acc = Math.round((correct / matched.length) * 100);
      const label = s.createdAt
        ? new Date(s.createdAt).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit' })
        : `#${idx + 1}`;
      res.push({ label, acc, total: matched.length, score: s.totalScore || 0 });
    });
    return res.slice(-10);
  }, [filteredSessions, opFilter]);

  const delta = points.length >= 2 ? points[points.length - 1].acc - points[0].acc : 0;

  return (
    <section className="qz-card p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-mist-border)] pb-2.5">
        <h2 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
          Tren Akurasi {opFilter === 'all' ? 'Semua Operasi' : OP_META[opFilter]?.label}
        </h2>
        {points.length >= 2 && (
          <span
            className={`text-xs font-semibold px-2.5 py-0.5 rounded-[200px] ${
              delta > 0
                ? 'bg-[var(--color-correct-bg)] text-[var(--color-correct)]'
                : delta < 0
                  ? 'bg-[var(--color-wrong-bg)] text-[var(--color-wrong)]'
                  : 'bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]'
            }`}
          >
            {delta > 0 ? `Naik +${delta}%` : delta < 0 ? `Turun ${delta}%` : 'Stabil'}
          </span>
        )}
      </div>

      {points.length === 0 ? (
        <p className="text-xs text-[var(--color-slate-veil)] py-6 text-center">
          Belum ada data tren sesi untuk operasi ini.
        </p>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg viewBox="0 0 520 170" className="w-full h-40 min-w-[320px]" role="img" aria-label="Grafik tren akurasi">
            {[0, 50, 100].map((tick) => {
              const y = 140 - (tick / 100) * 115;
              return (
                <g key={tick}>
                  <line x1="36" y1={y} x2="504" y2={y} stroke="#d9dde8" strokeDasharray="3 3" />
                  <text x="30" y={y + 4} textAnchor="end" fontSize="10" fill="#586380">
                    {tick}%
                  </text>
                </g>
              );
            })}

            {points.length > 1 && (
              <path
                d={points
                  .map((p, i) => {
                    const x = 44 + (i / (points.length - 1)) * 452;
                    const y = 140 - (p.acc / 100) * 115;
                    return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
                  })
                  .join(' ')}
                fill="none"
                stroke="#4255ff"
                strokeWidth="2.5"
              />
            )}

            {points.map((p, i) => {
              const x = points.length === 1 ? 270 : 44 + (i / (points.length - 1)) * 452;
              const y = 140 - (p.acc / 100) * 115;
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r="4.5" fill="#4255ff" stroke="#ffffff" strokeWidth="1.5">
                    <title>{`${p.label}: Akurasi ${p.acc}% (${p.total} soal)`}</title>
                  </circle>
                  <text x={x} y="160" textAnchor="middle" fontSize="10" fill="#586380">
                    {p.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

// Daftar Bagian Paling Banyak Kurang & Salah per Operasi
export function OperationWeaknessPanel({ allQuestions, opFilter, onStartTargetedDrill }) {
  const weakSpots = useMemo(() => {
    const bucket = {};
    allQuestions.forEach((q) => {
      let key = '';
      let label = '';
      let targetSpec = null;
      if (q.op === 'fractions') {
        const frac = detectFractionFromQuestion(q);
        if (!frac) return;
        key = `frac-${frac}`;
        label = `Pecahan ${frac}`;
        targetSpec = { type: 'fraction', fraction: frac, label };
      } else if (q.op === 'mul') {
        const { a, b } = parseOperands(q);
        if (!a || !b) return;
        const lo = Math.min(Math.abs(a), Math.abs(b));
        const hi = Math.max(Math.abs(a), Math.abs(b));
        key = `mul-${lo}x${hi}`;
        label = `Perkalian ${lo} × ${hi}`;
        targetSpec = { type: 'mul-pair', a: lo, b: hi, label };
      } else if (q.op === 'div') {
        const mDiv = String(q.question || '').match(/dibagi\s+(\d+)/i);
        const d = mDiv ? parseInt(mDiv[1], 10) : Math.abs(parseOperands(q).b || 0);
        if (!d) return;
        key = `div-${d}`;
        label = `Pembagian ÷${d}`;
        targetSpec = { type: 'divisor', divisor: d, label };
      } else if (q.op === 'add' || q.op === 'sub') {
        const { a, b } = parseOperands(q);
        const row = classifyAddSubRow(a, b);
        const carry = detectCarryOrBorrow(q.op, a, b, q.hasCarryOrBorrow);
        const rowNames = {
          'sat-sat': 'Satuan',
          'pul-sat': 'Puluhan & Satuan',
          'pul-pul': 'Puluhan',
          'rat-pul': 'Ratusan & Puluhan',
          'rat-rat': 'Ratusan',
        };
        const levelMap = {
          'sat-sat': 'satuan',
          'pul-sat': 'puluhan',
          'pul-pul': 'puluhan',
          'rat-pul': 'ratusan',
          'rat-rat': 'ratusan',
        };
        const sym = q.op === 'add' ? 'Tambah' : 'Kurang';
        const tag = q.op === 'add' ? (carry ? 'Menyimpan' : 'Tanpa Simpan') : carry ? 'Meminjam' : 'Tanpa Pinjam';
        key = `${q.op}-${row}-${carry}`;
        label = `${sym} ${rowNames[row]} (${tag})`;
        targetSpec = { type: 'op', op: q.op, level: levelMap[row], carry, label };
      } else {
        return;
      }

      if (!bucket[key]) bucket[key] = { key, label, targetSpec, total: 0, wrong: 0, totalTime: 0 };
      bucket[key].total += 1;
      if (!q.isCorrect) bucket[key].wrong += 1;
      bucket[key].totalTime += Number(q.timeTakenMs) || 3000;
    });

    return Object.values(bucket)
      .filter((b) => b.wrong > 0 || b.totalTime / b.total > 4500)
      .sort((a, b) => b.wrong - a.wrong || b.totalTime / b.total - a.totalTime / a.total)
      .slice(0, 5);
  }, [allQuestions]);

  return (
    <section className="qz-card p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-mist-border)] pb-2.5">
        <h2 className="text-base font-semibold text-[var(--color-ink-charcoal)]">
          Bagian Paling Banyak Salah / Lambat ({opFilter === 'all' ? 'Semua' : OP_META[opFilter]?.short})
        </h2>
        <span className="text-xs text-[var(--color-slate-veil)]">Top {weakSpots.length}</span>
      </div>

      {weakSpots.length === 0 ? (
        <p className="text-xs text-[var(--color-slate-veil)] py-4 text-center">
          Belum ada pola kelemahan dominan pada kategori ini.
        </p>
      ) : (
        <ul className="space-y-2">
          {weakSpots.map((item) => {
            const acc = Math.round(((item.total - item.wrong) / item.total) * 100);
            const avgSec = (item.totalTime / item.total / 1000).toFixed(1);
            return (
              <li
                key={item.key}
                className="p-2.5 rounded-[6px] bg-[var(--color-chalk-canvas)] border border-[var(--color-mist-border)] flex items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-semibold text-[var(--color-ink-charcoal)]">{item.label}</p>
                  <p className="text-[11px] text-[var(--color-slate-veil)]">
                    Akurasi {acc}% · Rata-rata {avgSec}s ({item.total} soal)
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    className={`font-math font-bold px-2 py-0.5 rounded-[200px] ${
                      item.wrong > 0
                        ? 'bg-[var(--color-wrong-bg)] text-[var(--color-wrong)]'
                        : 'bg-[var(--color-lilac-wash)] text-[var(--color-iris-bolt)]'
                    }`}
                  >
                    {item.wrong > 0 ? `${item.wrong} salah` : 'Lambat'}
                  </span>
                  {onStartTargetedDrill && item.targetSpec && (
                    <button
                      type="button"
                      onClick={() => onStartTargetedDrill({ ...item.targetSpec, beforeAcc: acc })}
                      className="qz-btn-pill min-h-[28px] px-2.5 text-[11px]"
                    >
                      Latih
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
