# Math Master: Dokumentasi Adaptive Multiplication Engine

Dokumentasi teknis dan pedagogis untuk **Adaptive Learning Engine & Learning Analytics** pada modul perkalian Math Master. Algoritma ini bersifat *rule-based*, deterministik/dapat dijelaskan, terpisah dari UI dan database, serta dapat dikonfigurasi secara terpusat.

---

## 1. Arsitektur & Struktur File

| File | Peran |
|---|---|
| `src/lib/adaptive/config.js` | Pusat seluruh parameter pembelajaran (bobot, ambang batas, interval SRS, cooldown, skor). |
| `src/lib/adaptive/engine.js` | Logika murni: Canonical Fact Generator, Mastery Engine, Spaced Repetition, Adaptive Selection, Diversity Engine, Fair Scoring, dan Analytics Aggregator. |
| `src/lib/adaptive/storage.js` | Penyimpanan lokal cepat (`localStorage`) agar pemilihan soal berikutnya berjalan tanpa latensi. |
| `backend/models/MultiplicationProfile.js` | Skema MongoDB untuk profil penguasaan per fakta + log percobaan *immutable*. |
| `backend/routes/api.js` | Endpoint `GET /api/adaptive/multiplication/:userId` dan `POST /api/adaptive/multiplication/attempt`. |
| `src/components/SpeedMath.jsx` | Integrasi pemilihan soal adaptif dan pencatatan percobaan saat ujian Hitung Cepat. |
| `src/components/AdaptiveMultiplicationPanel.jsx` | Heatmap Penguasaan Perkalian `1–12 × 1–12` (5 gradasi warna), pemilih rentang, dan inspeksi sel di Rapor. |
| `src/components/SpeedMathResults.jsx` | Heatmap perkalian khusus sesi pada modal selesai ujian. |

```mermaid
flowchart LR
    A["Siswa Menjawab Soal (SpeedMath)"] --> B["updateFactProfile (engine.js)"]
    B --> C["Simpan Instan (localStorage)"]
    B --> D["Sync API (POST /api/adaptive/multiplication/attempt)"]
    D --> E["MongoDB (MultiplicationProfile)"]
    C --> F["selectNextAdaptiveQuestion (Soal Berikutnya)"]
    E --> G["Rapor & Heatmap 1-12 (AdaptiveMultiplicationPanel)"]
```

---

## 2. Model Pengetahuan 3 Level

1. **Level Fakta Individual (Kanonik Komutatif)**
   - Identitas kanonik menggunakan format `min(a,b)xMax(a,b)` (contoh: `7 × 8` dan `8 × 7` berbagi profil utama `7x8`).
   - Untuk rentang `1–12`, terdapat **78 fakta kanonik** dan **144 orientasi soal**.
   - Statistik orientasi (`forward`: `a × b` dan `reverse`: `b × a`) tetap dicatat terpisah agar sistem dapat menyeimbangkan kedua bentuk soal.
2. **Level Tabel Perkalian (`×1` sampai `×12`)**
   - Mengagregasi rata-rata `masteryScore` dan cakupan seluruh fakta yang melibatkan angka tabel tertentu (misal tabel `×7`), sehingga kelemahan satu tabel utuh dapat terdeteksi.
3. **Level Keseluruhan (Mastery vs. Coverage Terpisah)**
   - **Penguasaan (*Mastery %*)**: Rata-rata `masteryScore` dari fakta yang sudah pernah dilatih.
   - **Cakupan (*Coverage %*)**: Persentase `fakta dilatih / total fakta dalam rentang` (misal `42 / 78`). Fakta yang belum dilatih tetap ditampilkan sebagai `–` pada heatmap.

---

## 3. Algoritma Skor Penguasaan (*Mastery Score* `0–100`)

Setiap jawaban memperbarui profil fakta dengan rumus:

$$\text{Mastery Score} = (\text{Recent Accuracy} \times 0.60) + (\text{Fluency Score} \times 0.20) + (\text{Consistency Score} \times 0.20)$$

### Rincian Komponen
1. **Recent Accuracy (`60%`)**:
   - Menggunakan jendela 6 percobaan terakhir (`recentWindowSize = 6`).
   - Menggabungkan *Exponentially Weighted Moving Average* (`alpha = 0.35`) dan rata-rata jendela (`50% EWMA + 50% Window Avg`), sehingga progres terbaru lebih cepat tercermin.
2. **Fluency Score (`20%`)**:
   - Dihitung **hanya dari jawaban benar tanpa bantuan** (*correct & unassisted*) menggunakan **median** dari hingga 15 waktu respons terakhir (`medianCorrectTimeMs`).
   - `<= 2.0 detik` → skor `100`
   - `>= 8.0 detik` → skor `10`
   - Di antara `2.0–8.0 detik` → interpolasi linear `10..100`.
3. **Consistency Score (`20%`)**:
   - Dihitung dari jumlah jawaban benar beruntun (`consecutiveCorrect`).
   - Mencapai `100` pada `5` jawaban benar berturut-turut (`consistencyStreakTarget = 5`).

### Ambang Status & Skala Warna Heatmap

| Skor Mastery | Status | Warna Heatmap |
|---|---|---|
| `90–100` | `mastered` (Sangat Lancar) | Hijau kuat (`#4ea677`) |
| `80–89` | `mastered` / `learning` | Hijau muda (`#9fd392`) |
| `60–79` | `learning` | Kuning (`#ebd377`) |
| `40–59` | `learning` / `struggling` | Oranye (`#efb066`) |
| `0–39` | `struggling` | Merah koral (`#e37c73`) |
| Belum dilatih (`–`) | `unpractised` | Abu-abu lembut (`#c5ccd8`) |

---

## 4. Spaced Repetition Engine

Setiap fakta memiliki jadwal tinjau ulang (`nextReviewAt`) berdasarkan jumlah tinjauan berhasil (`successfulReviews`):

- **Interval default (`spacedIntervalsHours`)**: `[1/60, 5/60, 1, 24, 72, 168, 336]` jam (`1 menit` → `5 menit` → `1 jam` → `1 hari` → `3 hari` → `7 hari` → `14 hari`).
- **Jawaban Benar**: `successfulReviews` naik 1, interval berpindah ke tingkat berikutnya.
- **Jawaban Salah**: `successfulReviews` berkurang 1 (minimal 0) dan interval di-reset ke `1 menit` agar segera diulang di sesi yang sama setelah cooldown 3 soal.

---

## 5. Adaptive Selection & Diversity Engine

Saat `selectNextAdaptiveQuestion(profilesMap, recentQueue, range)` dipanggil, setiap fakta kanonik dalam rentang diberi bobot probabilitas:

| Kondisi Fakta | Bobot Dasar | Label Prioritas |
|---|---|---|
| `struggling` (`mastery < 50`) | `55 + (100 - mastery) × 0.5` | Perlu Diperkuat |
| Jatuh tempo tinjau ulang (`nextReviewAt <= now`) | `42 + (100 - mastery) × 0.3` | Jadwal Ulang |
| Belum pernah dilatih (`totalAttempts === 0`) | `28` | Fakta Baru |
| `learning` (`50 <= mastery < 85`) | `24 + (100 - mastery) × 0.25` | Sedang Dilatih |
| `mastered` (`mastery >= 85`) | `6` | Cek Penguasaan |

### Aturan Keberagaman (*Diversity*)
- **Cooldown Fakta**: Jika fakta muncul dalam **3 soal terakhir** (`minCooldownQuestions = 3`), bobotnya dikalikan `0.05`.
- **Anti-Monoton Angka**: Jika angka operan yang sama sudah muncul **2 kali berturut-turut** (`maxSameOperandInRow = 2`), bobotnya dikalikan `0.4`.
- **Pemilihan Orientasi**: Untuk `a ≠ b`, sistem memilih orientasi (`a × b` vs `b × a`) yang jumlah percobaannya lebih sedikit.

---

## 6. Fair Adaptive Scoring

Untuk menjaga keadilan skor bagi siswa yang sering menerima soal sulit dari mesin adaptif (`calculateAdaptiveScore`):

- **Jawaban Benar Dasar**: `+10` poin
- **Bonus Kecepatan**: `+4` poin jika dijawab dalam `<= 2.0 detik`
- **Bonus Kesulitan Adaptif**: `+3` poin jika fakta memiliki `priorMastery < 60`
- **Jawaban Salah**: `-5` poin (skor minimum `0`)

---

## 7. Konfigurasi Parameter (`src/lib/adaptive/config.js`)

Seluruh bobot dan ambang batas dapat diubah di satu objek `ADAPTIVE_CONFIG`:

```js
export const ADAPTIVE_CONFIG = {
  defaultRange: { min: 1, max: 12 },
  masteryWeights: { recentAccuracy: 0.6, fluency: 0.2, consistency: 0.2 },
  recentWindowSize: 6,
  ewmaAlpha: 0.35,
  fluencyMs: { fast: 2000, slow: 8000 },
  consistencyStreakTarget: 5,
  statusThresholds: { mastered: 85, learning: 50 },
  spacedIntervalsHours: [0.5, 4, 24, 72, 168, 336],
  diversity: { minCooldownQuestions: 3, maxSameOperandInRow: 2 },
  scoring: { baseCorrect: 10, speedBonusFast: 4, adaptiveDifficultyBonus: 3, wrongPenalty: -5 },
};
```

---

## 8. Skema Database & Endpoint API

### Model `MultiplicationProfile` (`backend/models/MultiplicationProfile.js`)
- `userId`: `ObjectId` unik mengacu ke koleksi `User`.
- `facts`: `Map<canonicalId, FactProfile>` menyimpan seluruh metrik agregat (akurasi terbaru, rata-rata & median waktu, streak, skor & status penguasaan, jadwal SRS, dan statistik orientasi `forward`/`reverse`).
- `attempts`: Array log percobaan *immutable* (menyimpan hingga 500 percobaan terbaru: `canonicalId`, `a`, `b`, `question`, `submittedAnswer`, `correctAnswer`, `isCorrect`, `responseTimeMs`, `assisted`, `sessionId`, `mode`, `timestamp`).

### Endpoints
- `GET /api/adaptive/multiplication/:userId`
  - Mengembalikan `{ success: true, facts, attemptsCount }`.
- `POST /api/adaptive/multiplication/attempt`
  - Body: `{ userId, factProfile, attempt }`.
  - Melakukan *upsert* profil fakta terbaru ke `facts.<canonicalId>` sekaligus menambahkan catatan percobaan baru ke array `attempts`.
