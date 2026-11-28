# Ranked Mode Math Master

Ranked Mode mengukur performa yang diverifikasi di platform. Personal Exam tetap dapat dikonfigurasi dan disimpan ke rapor pribadi. Leaderboard mengambil hasil dari koleksi Ranked, sehingga riwayat skor yang dikirim browser tetap tersedia untuk belajar tanpa dihitung sebagai hasil resmi.

## Audit repositori

Sebelumnya backend menerima identitas, skor, dan durasi sesi dari browser. Peringkat mencampur pengaturan ujian yang berbeda. Beberapa rute membaca data berdasarkan identitas yang dikirim klien, akses guru menggunakan PIN statis, dan pendaftaran dapat mengambil alih akun lama tanpa kata sandi. Berkas konfigurasi lokal dan salinan dependensi juga tercatat di Git.

Sekarang login dan pendaftaran mengeluarkan cookie HttpOnly, SameSite=Lax, dengan atribut Secure di produksi. Token sesi diacak, disimpan sebagai hash, kedaluwarsa setelah tujuh hari, dan dicabut ketika logout. POST, PATCH, dan DELETE membutuhkan header `X-Math-Master: 1`. API beroperasi dari origin aplikasi tanpa CORS lintas origin. Rate limit memakai penghitung MongoDB. Server mengambil identitas pemilik dari cookie, menerapkan peran guru dan admin, dan mengembalikan pesan server yang tidak memuat detail database. Pendaftaran menolak semua username yang sudah ada. Operator dapat membantu pemilik akun lama setelah verifikasi identitas melalui prosedur pemulihan terpisah.

## Kompetisi dan penilaian

Secara default ada kompetisi mingguan berdurasi 60 detik dengan tiga percobaan resmi untuk setiap kombinasi topik dan tingkat. Minggu dimulai Senin pukul 00.00 dalam zona Asia/Jakarta. Hasil bulanan memakai waktu mulai percobaan pada bulan kalender setempat. Semua waktu disimpan dalam UTC. Spesifikasi ada di `backend/ranked/rules.js`. Admin dapat memilih preset topik dan kesulitan, menetapkan jadwal, durasi, kuota, dan versi aturan skor untuk kompetisi baru. Konfigurasi dipertahankan selama dan setelah partisipasi.

| Topik | Cara membedakan tingkat |
| --- | --- |
| Pecahan Istimewa | Kelompok penyebut dan arah konversi pecahan, desimal, dan persen |
| Hitung Cepat | Rentang bilangan, operasi, ukuran faktor, dan operand negatif |
| Aturan Pembagian | Panjang bilangan dan himpunan pembagi. Jawaban berupa sisa pembagian |

Server membuat maksimal 90 soal dengan pengacakan kriptografis, ID unik, pemeriksaan duplikasi teks, dan urutan tipe berulang. Urutan tipe yang tetap membuat distribusi pada awalan ujian bisa dibandingkan. Soal dan kunci disimpan di server. Browser menerima satu soal per permintaan. Pola ini mengurangi paparan soal masa depan dan membuat setiap soal tambahan bergantung pada satu perjalanan jaringan. Pengukuran respons mencakup latensi dan pemrosesan, sehingga hanya ditampilkan sebagai informasi dan tidak dipakai untuk memecahkan seri. Kunci serta pembahasan soal Ranked tidak diterbitkan.

Skor default dihitung sekali sebagai `max(0, 10 × benar − 5 × salah)`. Soal yang tidak dijawab bernilai nol. Akurasi dihitung dari jawaban yang tercatat. Hasil juga menyimpan jumlah jawaban, rata-rata dan median waktu respons, dan jawaban benar per menit dari durasi resmi. Setiap pengguna dapat menempati satu posisi per tampilan berdasarkan hasil terbaik yang memenuhi syarat. Skor lebih tinggi didahulukan, lalu akurasi lebih tinggi. Hasil yang sama berbagi posisi, seperti 1, 2, 2, 4, melalui operator `$rank` MongoDB. Percobaan kosong, hasil yang ditinjau atau dibatalkan, dan profil yang memilih tidak tampil dikecualikan dari peringkat publik. [Referensi operator peringkat MongoDB](https://www.mongodb.com/docs/manual/reference/operator/aggregation/rank/)

Peringkat mingguan memakai ID kompetisi terpilih. Bulanan dan sepanjang waktu menggabungkan hasil dengan sidik jari konfigurasi yang sama. Sidik jari meliputi topik, kesulitan, spesifikasi soal, durasi, kuota, batas jumlah soal, zona waktu, versi generator, dan versi aturan serta parameter skor. Pengguna yang menyembunyikan peringkat tetap dapat melihat skor terbaiknya. Nama publik dapat diatur sendiri. Peserta tanpa nama publik ditampilkan dengan alias.

## Penyimpanan dan integritas

| Koleksi | Tanggung jawab |
| --- | --- |
| `users` | Akun lama, peran, nama publik, dan visibilitas |
| `sessions` | Sesi pribadi dan telemetri rapor. Rekaman sebelum perubahan diklasifikasikan sebagai `legacy-unverified` |
| `authsessions`, `ratecounters` | Sesi dan penghitung dengan indeks TTL |
| `rankedchallenges` | Jadwal, konfigurasi yang dibekukan, indikator pembatalan, dan audit kompetisi |
| `rankedattempts` | Slot resmi, riwayat kunci mulai, soal privat, jawaban, tenggat, metrik, dan audit |
| `integrityevents` | Sinyal rangkaian respons cepat, format tak valid, dan ketidaksesuaian soal. TTL 30 hari |

Satu operasi membuat percobaan aktif sekaligus memakai slot. Indeks unik melindungi slot per pengguna dan kompetisi, kunci mulai, serta percobaan aktif. Jawaban ditulis jika soal, posisi, status, dan tenggat masih cocok. MongoDB menegakkan tenggat pada saat menulis. Permintaan yang diulang menerima keadaan terkini tanpa menambah skor. Pengguna dapat memulihkan percobaan dan tenggat yang sama setelah putus koneksi.

Percobaan kedaluwarsa diselesaikan secara idempoten ketika rute percobaan, kompetisi, atau peringkat terkait berikutnya diakses. Strategi ini berlaku pada Vercel tanpa timer persisten. Jika tak ada trafik terkait, status penyimpanan bisa tetap aktif sampai pembacaan berikutnya. Tenggat sudah berlaku selama masa itu. Percobaan yang ditinggalkan tetap memakai kuota. Hasil dengan rangkaian respons sangat cepat ditahan untuk peninjauan. Sinyal format dan urutan dicatat untuk investigasi. Data perilaku hanya berasal dari permintaan aplikasi.

Guru dapat membuka rekap sesi pribadi. Admin dapat membuat, mengaktifkan, menutup, dan membatalkan kompetisi, meninjau atau membatalkan hasil, serta memulihkan slot dari percobaan yang telah dibatalkan. Setiap tindakan mencatat aktor, waktu, dan alasan. Untuk soal cacat, kebijakan awal adalah membatalkan seluruh hasil kompetisi terdampak secara merata dan membuat kompetisi pengganti setelah memperbaiki generator. Rute pembatalan menandai satu kompetisi secara atomik dan seluruh peringkat memeriksa tanda itu. Rekaman percobaan tetap tersedia untuk audit.

## API

API berada di `/api`. Respons gagal berbentuk `{ "error": "pesan" }`. Status utama adalah 400 untuk data tidak valid, 401 untuk sesi yang diperlukan, 403 untuk izin, 404 untuk objek yang tidak tersedia bagi pemanggil, 409 untuk konflik status atau kuota, dan 429 untuk batas laju. Respons menggunakan `Cache-Control: private, no-store`.

| Metode dan rute | Akses dan input |
| --- | --- |
| `POST /auth/register`, `POST /auth/login` | Publik. Kirim `username`, `password`, dan `nama` untuk pendaftaran |
| `GET /auth/me`, `POST /auth/logout` | Baca akun sesi dan akhiri sesi |
| `PATCH /auth/profile` | Akun. Kirim `publicName`, `leaderboardVisible` |
| `POST /session`, `GET /analytics/:userId` | Pemilik sesi. Identitas diambil dari cookie |
| `GET /ranked/challenges`, `GET /ranked/challenges/:challengeId` | Publik. Detail privat untuk akun menjawab dengan percobaan aktif dan sisa kuota |
| `POST /ranked/challenges/:challengeId/start` | Akun. Kirim `key` UUID yang sama ketika mengulang permintaan |
| `GET /ranked/attempts/:attemptId`, `GET /ranked/attempts/:attemptId/result` | Pemilik. Percobaan, tenggat, soal aktif, atau hasil resmi |
| `POST /ranked/attempts/:attemptId/answer` | Pemilik. Kirim `questionId` dan `answer` berupa string |
| `POST /ranked/attempts/:attemptId/finish`, `POST /ranked/attempts/:attemptId/abandon` | Pemilik. Selesaikan jika kedaluwarsa atau tinggalkan percobaan aktif |
| `GET /leaderboard`, `GET /leaderboard/me` | Publik untuk peringkat. Akun untuk rute pribadi. Filter `category`, `difficulty`, `period`, `challengeId`, `page`. Ukuran halaman 10 |
| `GET /admin/all-data` | Guru atau admin. Rekap kelas |
| `GET /admin/ranked` | Admin. Rekap kompetisi dan percobaan. Pencarian dengan `attemptId` |
| `POST /admin/ranked/challenges` | Admin. Judul, topik, tingkat, durasi, kuota, tanggal, skor opsional, dan alasan |
| `PATCH /admin/ranked/challenges/:challengeId`, `POST /admin/ranked/challenges/:challengeId/void` | Admin. Status dan alasan untuk perubahan biasa, alasan saja untuk pembatalan seluruh hasil |
| `POST /admin/ranked/attempts/:attemptId/decision` | Admin. `action` berisi `review`, `verify`, `invalidate`, atau `restore`, disertai `reason` |

## Migrasi, deployment, dan rollback

1. Cadangkan database dan uji dengan salinan terisolasi. Kredensial yang pernah dicatat dalam Git perlu dirotasi oleh pemilik sistem. Menghapus berkas dari indeks Git mempertahankan salinan di disk serta riwayat commit lama.
2. Dari root repositori, jalankan `npm ci` dan `npm ci --prefix backend`. Gunakan MongoDB 8.0 sebagai versi yang diuji dan Node.js yang didukung Vercel dan memenuhi minimum Mongoose 9, yaitu 20.19.0. Untuk lokal, salin `backend/.env.example` ke `backend/.env`. Pasang `MONGODB_URI` sebagai environment variable di Vercel dan konfigurasikan akses jaringan database untuk fungsi aplikasi. `RANKED_TIMEZONE` dan `RANKED_ANSWERS_PER_MINUTE` bersifat opsional.
3. Daftarkan akun normal untuk operator, lalu tetapkan `role: 'admin'` atau `role: 'teacher'` untuk akun yang sudah diverifikasi melalui konsol database tepercaya. Jalankan aplikasi baru. MongoDB akan membuat indeks, termasuk indeks unik yang dipastikan sebelum percobaan baru dapat dibuat. Pastikan izin membuat indeks tersedia sebelum membuka Ranked Mode.
4. Klasifikasi riwayat dapat dibaca tanpa migrasi. Untuk menuliskannya secara eksplisit, jalankan `node backend/scripts/migrate-personal.cjs` dengan `MONGODB_URI` yang sengaja disetel untuk melihat jumlah kandidat. Tambahkan `--apply` setelah memeriksa target. Perintah hanya mengisi metadata sesi yang belum memiliki klasifikasi dan dapat diulang.
5. Uji Preview Vercel dari root proyek dengan build dan Node Function yang ditetapkan di `vercel.json`. Pastikan login, hasil pribadi, mulai Ranked, submit, dan peringkat berfungsi sebelum promosi.
6. Untuk rollback, alihkan ke revisi terakhir yang diketahui aman atau tutup akses ke peringkat sementara. Simpan koleksi Ranked, sesi, dan audit. Hindari mengekspos kembali rute lama yang menerima PIN publik, identitas browser, atau skor kompetitif tanpa verifikasi. Sesi login server dapat dibiarkan kedaluwarsa selama rollback.

## Validasi dan batas interpretasi

Jalankan `npm test` untuk uji matematika dan peraturan. Atur `MATH_MASTER_TEST_MONGODB_URI=mongodb://127.0.0.1:27193` ke MongoDB uji loopback untuk menjalankan integrasi di database baru dengan nama acak. Setelah build, jalankan `node backend/tests/ranked-browser.cjs` dengan Playwright dan Chromium yang tersedia serta variabel MongoDB uji yang sama. `MATH_MASTER_TEST_BUILD` dapat menunjuk ke hasil build di luar `dist`.

Pengujian menjalankan 450 rangkaian dari sembilan preset. Pemeriksaan meliputi campuran tipe sepanjang urutan, panjang angka, tanda, duplikasi, dan jawaban. Simulasi tambahan membandingkan 300 percobaan tebak acak. Dalam soal biner, +10/−5 memberi ekspektasi +2,5 poin per tebakan sebelum batas nol. Salah satu uji menghasilkan rata-rata 224,4 poin untuk 90 pilihan biner dan 0,9 untuk 90 tebakan sisa pembagian. Sisa pembagian dengan pembagi 2, 5, dan 10 memberi ekspektasi −1 poin per soal untuk satu siklus tebakan seragam sebelum batas nol. Batas nol masih memungkinkan sebagian tebakan memperoleh skor positif. Jika soal biner kembali dipakai secara merata, pertimbangkan penalti setara poin benar dalam versi skor kategori tersendiri.

Kesetaraan kesulitan dan dampak latensi perlu dikalibrasi dengan data peserta. Web tanpa pengawasan tidak dapat memastikan siswa bekerja mandiri atau tanpa alat eksternal. Simulasi mengukur karakter generator dan scoring di bawah asumsi yang dinyatakan, bukan kompetensi siswa. Data kelas saat ini dapat dibaca oleh akun guru yang diberi peran. Model sekolah dengan pembatasan per kelas memerlukan pemetaan keanggotaan tersendiri.

## Berkas implementasi

- `backend/auth.js`, `backend/routes/api.js`, `backend/server.js`, `backend/models/User.js`, `backend/models/Session.js`
- `backend/ranked/rules.js`, `backend/ranked/models.js`, `backend/ranked/routes.js`, `backend/scripts/migrate-personal.cjs`
- `backend/tests/ranked-rules.test.cjs`, `backend/tests/ranked-api.test.cjs`, `backend/tests/ranked-browser.cjs`, `package.json`
- `src/App.jsx`, `src/lib/api.js`, `src/components/LeaderboardView.jsx`, `src/components/RankedExam.jsx`, `src/components/RankedAdmin.jsx`, `src/components/TeacherView.jsx`
- `src/components/QuizFractions.jsx`, `src/components/DivisibilityMode.jsx`, `src/components/SpeedMath.jsx`
- `.gitignore`, `backend/.env.example`, `RANKED.md`
