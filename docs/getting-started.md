# Memulai, gratis

## Prasyarat

- Node.js 20+
- Akun GitHub gratis (untuk issue dan Actions, opsional untuk demo lokal)
- Salah satu otak: Muse, atau OpenCode + model gratis/lokal

## Jalur Muse

1. Clone repo ini.
2. Minta Muse membaca `ORCHESTRATOR.md` dan menjalankan siklus dari
   file story di `stories/`.
3. Jawab di tiga gerbang manusia: sesudah QA review, sesudah test
   plan, sebelum merge.

## Jalur OpenCode (gratis)

1. Pasang OpenCode, pilih model gratis bawaan atau model lokal Ollama.
   Catatan: model gratis bawaan berotasi dan sebagian me-retain
   prompt, pakai hanya untuk kode publik.
2. Opsional, ambil definisi resmi Playwright Test Agents:
   `npx playwright init-agents --loop=opencode`
3. Arahkan OpenCode ke playbook di `agents/` dan aturan di
   `ORCHESTRATOR.md`, jalankan siklus yang sama.

## Menjalankan test demo

```
npm install
npx playwright install chromium
npm test
```

Target default `https://ujicatat.vercel.app`, bisa diganti lewat
`TARGET_URL`. Test demo read-only dan signed-out.
