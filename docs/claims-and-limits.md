# Klaim dan batas

## Yang diklaim

- Workflow multi-agent dengan gerbang manusia, playbook portabel,
  evidence dari run asli yang bisa dicek.
- Angka di report berasal dari run yang benar-benar terjadi.

## Yang tidak diklaim

- Bukan 100% automated. Manusia menyetujui di tiga gerbang.
- Bukan zero-human. Test hasil generate tetap direview.
- Bukan "weeks to hours" tanpa baseline. Waktu siklus dilaporkan dari
  run sendiri, apa adanya.
- Healer tidak auto-merge. Patch adalah usulan, manusia yang
  memutuskan, outcome-nya dicatat diterima atau ditolak.
- Assertion dilindungi: healer dilarang mengubah assertion atau
  menghapus test yang gagal. Kegagalan yang ternyata bug app
  dilaporkan sebagai bug, bukan di-heal sampai hijau.
- Demo read-only terhadap production. Permukaan privat atau admin app
  target tidak masuk evidence publik.
