import { useCallback, useEffect, useState } from 'react';
import { changeRankedChallenge, createRankedChallenge, fetchRankedAdmin, reviewRankedAttempt, voidRankedChallenge } from '../lib/api';
import { RANKED_CATEGORIES, RANKED_DIFFICULTIES } from './LeaderboardView';

const field = 'qz-input mt-1 block w-full p-2';

export default function RankedAdmin() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const refresh = useCallback(async () => {
    try {
      setData(await fetchRankedAdmin(selectedId));
    } catch (error) {
      setStatus(error.message);
    }
  }, [selectedId]);
  useEffect(() => { refresh(); }, [refresh]);

  const save = async (operation) => {
    setBusy(true);
    setStatus('');
    try {
      await operation();
      setStatus('Perubahan disimpan dalam audit.');
      await refresh();
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  };

  const create = (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    save(() => createRankedChallenge({
      ...values, durationSeconds: Number(values.durationSeconds), maxAttempts: Number(values.maxAttempts),
      scoring: { version: Number(values.version), correct: Number(values.correct), wrong: Number(values.wrong) },
      startsAt: new Date(values.startsAt).toISOString(), endsAt: new Date(values.endsAt).toISOString(),
    }));
  };

  return (
    <section className="qz-card space-y-4 p-4 sm:p-6">
      <h2 className="text-xl font-bold">Administrasi Ranked</h2>
      <details>
        <summary className="cursor-pointer font-semibold">Buat kompetisi</summary>
        <form onSubmit={create} className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <label>Judul<input name="title" className={field} required maxLength={100} /></label>
          <label>Topik<select name="category" className={field}>{Object.entries(RANKED_CATEGORIES).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>
          <label>Kesulitan<select name="difficulty" className={field}>{Object.entries(RANKED_DIFFICULTIES).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>
          <label>Durasi (detik)<input name="durationSeconds" type="number" min="15" max="300" defaultValue="60" required className={field} /></label>
          <label>Kesempatan resmi<input name="maxAttempts" type="number" min="1" max="10" defaultValue="3" required className={field} /></label>
          <label>Poin benar<input name="correct" type="number" min="1" max="100" defaultValue="10" required className={field} /></label>
          <label>Penalti salah<input name="wrong" type="number" min="0" max="100" defaultValue="5" required className={field} /></label>
          <label>Versi skor<input name="version" type="number" min="1" defaultValue="1" required className={field} /></label>
          <p className="self-end text-xs text-[var(--color-slate-veil)]">Gunakan versi baru jika aturan skor berubah.</p>
          <label>Mulai (waktu perangkat)<input name="startsAt" type="datetime-local" required className={field} /></label>
          <label>Berakhir (waktu perangkat)<input name="endsAt" type="datetime-local" required className={field} /></label>
          <label>Alasan<input name="reason" required minLength={5} maxLength={500} className={field} /></label>
          <button type="submit" disabled={busy} className="qz-btn-pill min-h-11 px-4">Simpan kompetisi</button>
        </form>
      </details>
      {status && <p role="status" className="text-sm">{status}</p>}
      {data && (
        <>
          <details>
            <summary className="cursor-pointer font-semibold">Kompetisi dan partisipasi</summary>
            <div className="mt-2 divide-y divide-[var(--color-mist-border)]">
              {data.challenges.map((challenge) => (
                <div key={challenge._id} className="space-y-2 py-3">
                  <p className="font-semibold">{challenge.title} · {RANKED_DIFFICULTIES[challenge.difficulty]} · {challenge.voidedAt ? 'dibatalkan' : challenge.status}</p>
                  <p className="text-xs">{data.participation.filter((part) => part._id.challenge === challenge._id).map((part) => `${part.count} ${part._id.state}`).join(' · ') || 'Belum ada percobaan'}</p>
                  {!challenge.voidedAt && (
                    <DecisionForm busy={busy} choices={{ ...(challenge.status === 'scheduled' ? { open: 'Aktifkan' } : {}),
                        ...(challenge.status !== 'closed' ? { closed: 'Tutup' } : {}), void: 'Batalkan seluruh hasil kompetisi' }}
                      onDecision={(status, reason) => save(() => status === 'void'
                        ? voidRankedChallenge(challenge._id, reason)
                        : changeRankedChallenge(challenge._id, { status, reason }))} />
                  )}
                  <AuditLog events={challenge.audit} />
                </div>
              ))}
            </div>
          </details>
          <details>
            <summary className="cursor-pointer font-semibold">Tinjau percobaan</summary>
            <form className="mt-2 flex flex-wrap gap-2 text-sm" onSubmit={(event) => { event.preventDefault(); setSelectedId(search.trim()); }}>
              <input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="ID percobaan" placeholder="Cari ID percobaan" className="qz-input px-2" />
              <button type="submit" className="qz-btn-utility px-3 py-2">Cari</button>
              {selectedId && <button type="button" className="qz-btn-utility px-3 py-2" onClick={() => { setSearch(''); setSelectedId(''); }}>Semua</button>}
            </form>
            {data.attempts.length === 0 && <p className="mt-2 text-sm">Belum ada percobaan yang cocok.</p>}
            <div className="mt-2 divide-y divide-[var(--color-mist-border)]">
              {data.attempts.map((attempt) => (
                <div key={attempt._id} className="space-y-2 py-3">
                  <p className="break-all font-math text-sm">{attempt._id} · {attempt.integrity}</p>
                  <p className="text-sm">{attempt.result?.score ?? '—'} poin · {attempt.signals.join(', ')}</p>
                  <DecisionForm busy={busy} choices={attempt.integrity === 'invalidated' ? (attempt.slot ? { restore: 'Pulihkan kesempatan' } : {}) :
                    ['completed', 'expired', 'under-review'].includes(attempt.state) ? {
                      ...(attempt.integrity !== 'verified' ? { verify: 'Verifikasi hasil' } : {}),
                      ...(attempt.state !== 'under-review' ? { review: 'Tandai untuk peninjauan' } : {}),
                      invalidate: 'Batalkan hasil',
                    } : {}}
                    onDecision={(action, reason) => save(() => reviewRankedAttempt(attempt._id, { action, reason }))} />
                  <AuditLog events={attempt.audit} />
                </div>
              ))}
            </div>
          </details>
        </>
      )}
    </section>
  );
}

function AuditLog({ events }) {
  if (!events?.length) return null;
  return <details className="text-xs"><summary className="cursor-pointer">Riwayat audit</summary>
    <ul>{events.map((item, index) => <li key={index}>{new Date(item.at).toLocaleString('id-ID')} · {item.action} · {item.reason} · {item.actor}</li>)}</ul>
  </details>;
}

function DecisionForm({ busy, choices, onDecision }) {
  if (!Object.keys(choices).length) return null;
  return (
    <form className="flex flex-wrap gap-2 text-sm" onSubmit={(event) => {
      event.preventDefault();
      const values = new FormData(event.currentTarget);
      onDecision(values.get('action'), values.get('reason'));
    }}>
      <select aria-label="Tindakan" name="action" className="qz-input px-2">{Object.entries(choices).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
      <input name="reason" aria-label="Alasan" placeholder="Alasan keputusan" required minLength={5} maxLength={500} className="qz-input px-2" />
      <button type="submit" disabled={busy} className="qz-btn-utility px-3 py-2">Terapkan</button>
    </form>
  );
}
