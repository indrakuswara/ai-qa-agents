# Siklus demo: story 001 dari awal sampai akhir

Dokumen ini menceritakan satu siklus QA multi-agent yang benar-benar
dijalankan pada 21 Desember 2026, dengan angka hasil run yang asli.
Targetnya permukaan publik UjiCatat di https://ujicatat.vercel.app,
dalam keadaan belum login dan read-only: tidak ada proses sign-in,
tidak ada data yang dibuat, diubah, atau dihapus di production.

Status akhir siklus: **menunggu Human gate 3**, yaitu persetujuan
final Juple sebelum merge atau publish. Hasil suite terakhir adalah
6 test lolos dan 2 test gagal, dan kegagalan itu disengaja dibiarkan
terlihat karena bug-nya ada di aplikasi, bukan di test.

## Story-nya

Story 001 meminta permukaan publik UjiCatat berperilaku bisa ditebak
untuk pengunjung tanpa akun, supaya share link dan pintu sign-in tidak
membocorkan data privat dan tidak membuat pengunjung mentok. Empat
acceptance criteria-nya:

1. Membuka root URL saat belum login diarahkan ke halaman login.
2. Halaman login menampilkan produk dan opsi sign-in GitHub.
3. Share link dengan token tidak valid atau sudah dicabut menampilkan
   pesan tidak tersedia yang jelas dan tidak mengekspos data suite
   atau case.
4. Tidak ada halaman publik yang menampilkan kontrol edit atau data
   project privat.

Di luar cakupan: sign-in beneran (tidak ada kredensial di siklus
demo), membuat atau mengubah data di production, dan halaman khusus
pemilik. Teks story lengkapnya ada di
[stories/001-public-share-and-login.md](../stories/001-public-share-and-login.md).

## Alur agent-nya

Urutan kerja mengikuti [ORCHESTRATOR.md](../ORCHESTRATOR.md), dengan
human gate di antara tahap-tahap penting:

1. **story-intake** membaca story dan menegaskan ulang cakupan serta
   acceptance criteria-nya.
2. **qa-reviewer** mencari celah dan ambiguitas. Hasilnya 10 gap
   (G1 sampai G10) dan 11 pertanyaan persis untuk PO, misalnya format
   share link yang tidak disebut di story, kata "jelas" pada pesan
   tidak tersedia yang belum punya patokan teks, dan AC4 yang
   berbentuk negatif universal tanpa daftar halaman. Di Human gate 1,
   gap-gap itu diterima untuk demo dengan asumsi eksplisit A1 sampai
   A7, dan pertanyaannya dicatat, bukan dijawab. Hasil kedua agent
   ini ada di
   [reports/001-intake-and-review.md](../reports/001-intake-and-review.md).
3. **test-planner** mengeksplorasi aplikasi secara read-only (request
   `curl` tanpa cookie) lalu menulis test plan: 8 skenario S1 sampai
   S8, terdiri dari 2 happy, 3 edge, dan 3 negative, masing-masing
   dipetakan ke acceptance criteria. Eksplorasi itu menemukan antara
   lain root membalas `307` ke `/login?next=%2F`, halaman login
   menampilkan link "Continue with GitHub", dan token share tidak
   valid membalas `404` dengan heading "Link not found". Plan-nya ada
   di [specs/001-public-share-and-login.md](../specs/001-public-share-and-login.md).
4. **test-generator** menulis test Playwright dari plan tersebut di
   `tests/001-public-share-and-login.spec.ts` dan menjalankannya
   terhadap production dalam keadaan belum login.
5. **test-healer** hanya bekerja karena ada test yang gagal. Tugasnya
   mendiagnosis dan mengusulkan patch, bukan mengubah assertion
   sendiri. Setiap usulan heal diterima atau ditolak manusia, dan
   hasilnya dicatat.
6. **sign-off-reporter** menulis laporan siklus dengan angka asli dan
   bukti, yaitu
   [reports/001-sign-off.md](../reports/001-sign-off.md) dan dokumen
   ini. Setelah itu Human gate 3: persetujuan final sebelum merge
   atau publish.

## Hasil run pertama

Run pertama dari test-generator: **5 lolos, 3 gagal** dari 8 test,
durasi Playwright **31,6 detik** (wall time 33 detik), 1 worker,
Chromium headless shell.

Yang lolos:

- S1: root saat belum login diarahkan ke halaman login.
- S2: halaman login menampilkan produk dan opsi sign-in GitHub.
- S3: link GitHub mengarah ke endpoint auth yang benar. Link ini
  hanya dicek keberadaan dan `href`-nya, tidak diklik, karena klik
  berarti memulai proses sign-in yang di luar cakupan.
- S7: path tidak dikenal saat belum login diarahkan ke login dengan
  target kembali.
- S8: halaman publik yang dicek tidak menampilkan kontrol edit atau
  data project privat.

Yang gagal adalah S4, S5, dan S6, dan ketiganya gagal hanya pada
assertion judul halaman (document title). Status, heading, dan pesan
di halaman semuanya benar:

- S4 (`/share/invalid-token-xyz`): judul yang diharapkan
  `Link not found · UjiCatat`, judul browser setelah hydration
  ternyata `Shared UjiCatat document`.
- S5 (`/share/revoked-token-xyz`): harapan dan hasil yang sama
  persis dengan S4.
- S6 (`/share` tanpa token): judul yang diharapkan
  `404: This page could not be found.`, judul browser setelah
  hydration ternyata `UjiCatat`.

Akar masalahnya sama: judul yang diharapkan test berasal dari
observasi `curl` terhadap HTML hasil render server (SSR), sedangkan
judul browser setelah hydration berbeda. Test-generator sengaja tidak
mengubah assertion supaya cocok dengan judul browser, karena mengubah
assertion bukan keputusan generator atau healer. Ketidakcocokan itu
diserahkan ke healer dan human gate.

Bukti run pertama:
[evidence/generator-run.txt](../evidence/generator-run.txt) dan
screenshot halaman login saat belum login di
[evidence/login-page.png](../evidence/login-page.png).

## Diagnosis healer dan keputusan heal

Healer memverifikasi ulang langsung ke production, membandingkan HTML
SSR lewat `curl` dengan judul browser setelah hydration. Kesimpulannya
ada di [reports/001-healer-proposal.md](../reports/001-healer-proposal.md),
dan intinya dua kasus ini berbeda sifat:

- **S4 dan S5 adalah inkonsistensi aplikasi.** HTML SSR sudah benar,
  judulnya `Link not found · UjiCatat`, artinya server tahu link-nya
  tidak valid. Setelah hydration judul berubah jadi
  `Shared UjiCatat document`, judul yang pantasnya untuk dokumen
  share yang valid, padahal heading di halaman yang sama bilang
  "Link not found" dan statusnya `404`. Judul dan isi halaman saling
  bertentangan. Meng-heal test supaya mengharapkan
  `Shared UjiCatat document` berarti mengesahkan kontradiksi itu dan
  menghapus satu-satunya cek yang menangkapnya. Jadi heal dari sisi
  test **ditolak**. Sebagai gantinya healer menulis draf bug report
  dengan severity **Low**: tidak ada data yang bocor dan pesan di
  halaman jelas, dampaknya judul tab, history, dan pengumuman screen
  reader yang menyesatkan. Test dibiarkan apa adanya dan akan lolos
  sendiri begitu metadata aplikasi diperbaiki; rerun itulah buktinya.
- **S6 adalah kesalahan spesifikasi dari observasi SSR.** HTML SSR
  untuk `/share` ternyata memuat dua tag `<title>` sekaligus, yaitu
  judul 404 generik dan judul aplikasi `UjiCatat`. Planner mencatat
  yang pertama, browser berakhir memakai yang kedua. Judul hasil
  hydration `UjiCatat` tidak bertentangan dengan isi halaman 404-nya,
  jadi healer mengusulkan Patch B: ubah spesifikasi dan test supaya
  mengharapkan judul `UjiCatat`. Patch B ini **diterima dan
  diterapkan**. Tag title ganda di HTML tetap dicatat sebagai catatan
  kebersihan aplikasi, terpisah dari keputusan ini.

Keputusan heal di atas diterapkan orchestrator di human gate sebagai
**keputusan proxy**. Persetujuan final Juple masih menunggu di Human
gate 3, jadi kedua keputusan itu tercatat tetapi belum final
disetujui dia.

### Demo locator healing

Tidak satu pun kegagalan asli S4 sampai S6 disebabkan locator yang
bergeser, jadi kemampuan locator healing didemokan terpisah di halaman
login production, read-only. Locator sengaja dirusak memakai role
yang salah, `page.getByRole("button", { name: "Continue with GitHub" })`:
hasilnya `count=0` dan menunggu elemen itu terlihat berakhir timeout
(timeout 3000ms yang diset untuk demo), karena kontrol itu sebenarnya
link, bukan button. Locator hasil heal,
`page.getByRole("link", { name: "Continue with GitHub" })`, cocok
dengan halaman live: `count=1`, terlihat, dan
`href=/api/auth/github?next=%2F`, persis seperti yang diasertakan S3.
Ini demo dengan locator yang sengaja dirusak, bukan kegagalan yang
terjadi di suite. Di siklus ini tidak ada locator suite yang perlu
di-heal.

## Hasil rerun

Setelah Patch B diterapkan, suite dijalankan ulang. Hasilnya
**6 lolos, 2 gagal**, durasi **26,2 detik**. File hasil run mencatat
durasi 26210,862 ms, 6 test lolos sesuai harapan, 2 gagal tidak
sesuai harapan, 0 dilewati, 0 flaky:
[evidence/run-results.json](../evidence/run-results.json).

S6 sekarang lolos dengan ekspektasi judul yang sudah diamendemen. S4
dan S5 tetap gagal pada assertion judul yang sama, dan memang itu
yang diinginkan: bug judul di aplikasi masih terbuka, jadi siklus ini
tidak diklaim hijau. Angka durasi di sini adalah waktu terukur dari
run terhadap production, termasuk waktu jaringan dan timeout assertion
pada test yang gagal, jadi jangan dibaca sebagai benchmark performa.

Ringkasan per acceptance criteria:

| Kriteria | Skenario | Hasil |
| --- | --- | --- |
| AC1 root diarahkan ke login saat belum login | S1, S7 | Lolos di kedua run |
| AC2 login menampilkan produk dan opsi GitHub | S2, S3 | Lolos di kedua run, link tidak diklik |
| AC3 token share tidak valid atau dicabut menampilkan pesan tidak tersedia, tanpa data suite/case | S4, S5, S6 | S6 lolos setelah Patch B. S4/S5: status `404`, heading, dan pesan benar serta tidak ada data yang terekspos, tetapi judul setelah hydration bertentangan dengan halaman, jadi kedua test gagal sampai judul aplikasi diperbaiki |
| AC4 tidak ada kontrol edit atau data project privat di halaman publik | S1, S3, S4, S5, S6, S7, S8 | Lolos pada halaman publik yang dienumerasi dan dicek, dengan batasan di bawah |

## Batasan yang jujur

- **Read-only dan belum login saja.** Tidak ada sign-in, tidak ada
  kredensial, tidak ada data yang dibuat, diubah, atau dihapus.
  Perilaku setelah login sama sekali tidak teruji di siklus ini.
- **Share link yang valid tidak diuji.** Tidak ada token share dari
  pemilik yang disediakan, jadi jalur happy path share yang valid di
  luar siklus ini.
- **Kasus token dicabut adalah proxy.** S5 memakai token yang tidak
  pernah diterbitkan (`/share/revoked-token-xyz`) dan mengasertakan
  respons tidak tersedianya identik dengan S4. Siklus buat-lalu-cabut
  yang sebenarnya tidak dijalankan karena itu berarti membuat data,
  yang dilarang story di siklus ini.
- **"Tidak ada data privat" dicek lewat proxy yang bisa diamati.**
  Test memeriksa tidak adanya daftar project, suite, dan case serta
  tidak adanya kontrol yang mengubah data pada halaman publik yang
  dienumerasi (`/`, `/login`, share link tidak valid, `/share`, satu
  path tidak dikenal). Tidak ada nama privat canary yang bisa dicari,
  dan daftar halamannya dienumerasi oleh plan, bukan terbukti lengkap.
  Run hijau tidak boleh dibaca sebagai bukti tidak ada halaman publik
  mana pun yang bisa bocor.
- **Pertanyaan gate 1 diterima sebagai asumsi, bukan dijawab.** Sebelas
  pertanyaan untuk PO di laporan intake, misalnya kontrak format
  share link, kontrak redirect, patokan teks persis, dan cakupan
  viewport serta aksesibilitas, masih terbuka. Siklus berjalan dengan
  asumsi A1 sampai A7 yang tercatat di laporan itu.
- **Teks persis diasertakan seperti terobservasi pada 21 Desember
  2026.** Kalau teks production berubah, ekspektasi yang terdampak
  harus diobservasi ulang di human gate, bukan di-heal dengan
  melemahkan assertion.
- **Alur sign-in GitHub itu sendiri tidak terverifikasi.** Yang dicek
  hanya keberadaan, label, dan `href` link-nya. Apakah GitHub
  menerima request-nya tidak diuji.
- **Satu engine browser, satu run untuk tiap tahap.** Kedua run
  memakai Chromium headless shell dengan 1 worker terhadap
  production. Browser lain, viewport lain, dan kondisi jaringan lain
  tidak diukur di siklus ini.
- **Bug S4/S5 masih terbuka.** Sampai perbaikan metadata aplikasi
  masuk, hasil suite untuk story ini adalah 6 lolos, 2 gagal.

## Yang menunggu keputusan

Human gate 3 masih pending. Keputusan yang menunggu Juple:

1. Mengonfirmasi atau membatalkan keputusan heal proxy: menolak heal
   sisi test untuk S4/S5 (bug judul severity Low yang diajukan
   sebagai gantinya) dan menerima amendemen spesifikasi Patch B
   untuk S6.
2. Menentukan apakah bug judul diperbaiki di aplikasi sekarang, dengan
   S4/S5 di-rerun tanpa perubahan sebagai bukti, atau diterima dulu
   sebagai kegagalan yang diketahui.
3. Menyetujui laporan sign-off dan dokumen ini untuk merge atau
   publish, atau meminta perubahan.

Sampai keputusan itu ada, statusnya tetap menunggu gate 3 dan hasil
suite tetap 6 lolos, 2 gagal.
