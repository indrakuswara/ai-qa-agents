# Playbook per agent

## story-intake

- Peran: membaca story, menyatakan ulang scope, acceptance criteria,
  dan out-of-scope.
- Input: file story atau GitHub Issue.
- Output: ringkasan intake.
- Gerbang: tidak ada.
- Contoh demo: story 001 diringkas jadi 4 acceptance criteria dan 3
  out-of-scope, plus observasi read-only status redirect root.

## qa-reviewer

- Peran: mereview story seperti QA lead, menandai gap, ambiguitas,
  klaim yang tidak bisa diuji, risiko, dan daftar pertanyaan persis
  untuk PO.
- Input: story + ringkasan intake.
- Output: daftar gap + pertanyaan PO.
- Gerbang: gerbang manusia 1 sesudahnya.
- Contoh demo: 10 gap ditemukan, yang paling penting format token
  share link tidak dinyatakan di story.

## test-planner

- Peran: menjelajahi app secara read-only, memetakan flow, menulis
  spec test plan Markdown.
- Input: story yang sudah lewat gerbang 1 + URL app.
- Output: `specs/<story>.md`.
- Gerbang: gerbang manusia 2 sesudahnya.
- Contoh demo: 8 skenario untuk permukaan publik UjiCatat, terpetakan
  ke acceptance criteria.

## test-generator

- Peran: mengubah spec yang disetujui jadi test Playwright TypeScript,
  memverifikasi locator ke app live, menjalankan test.
- Input: spec yang disetujui.
- Output: `tests/*.spec.ts` + hasil run.
- Gerbang: tidak ada, tapi assertion tidak boleh dilemahkan demi hijau.
- Contoh demo: 8 test ditulis, run pertama 5 lulus 3 gagal, kegagalan
  dilaporkan apa adanya.

## test-healer

- Peran: mendiagnosis test gagal, mengusulkan patch locator, wait,
  atau data. Dilarang mengubah assertion dan menghapus test.
- Input: test gagal + artefak run.
- Output: usulan patch + diagnosis.
- Gerbang: manusia menerima atau menolak tiap patch.
- Contoh demo: tiga kegagalan title didiagnosis, satu inkonsistensi
  title app dilaporkan sebagai bug, bukan di-heal diam-diam.

## sign-off-reporter

- Peran: menulis report siklus dengan hasil nyata dan evidence.
- Input: semua artefak siklus.
- Output: `reports/<story>-sign-off.md`.
- Gerbang: gerbang manusia 3 sebelum merge.
- Contoh demo: report siklus 001 dengan angka run asli dan outcome
  heal diterima atau ditolak.
