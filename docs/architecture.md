# Arsitektur

Satu orchestrator, enam agent spesialis, tiga gerbang manusia. Playbook
tiap agent adalah file Markdown portabel di `agents/`.

```mermaid
flowchart TD
    S[Story] --> I[story-intake]
    I --> R[qa-reviewer]
    R --> G1{Gerbang manusia 1}
    G1 --> P[test-planner]
    P --> G2{Gerbang manusia 2}
    G2 --> GEN[test-generator]
    GEN --> RUN[Playwright run]
    RUN -->|gagal| H[test-healer: usulan patch]
    H --> HG{Manusia terima / tolak}
    HG --> RUN
    RUN -->|lulus / tercatat| SO[sign-off-reporter]
    SO --> G3{Gerbang manusia 3: merge}
```

## Kenapa Muse sebagai otak

Orchestrator butuh kemampuan merangkai subagent, membaca repo dan
issue, menjalankan browser dan test, lalu menulis report. Muse sudah
menyediakan itu di workflow harian pemilik repo, tanpa biaya tambahan.
Agent spesialis dijalankan sebagai subagent dengan konteks sendiri,
hasilnya kembali sebagai ringkasan dan artefak file.

## Portabilitas ke OpenCode

Playbook ditulis runtime-netral: frontmatter sederhana (name, role,
input, output, human_gate) dan aturan dalam bahasa biasa. Runtime
gratis seperti OpenCode bisa menjalankan playbook yang sama dengan
model gratis atau lokal. Definisi planner, generator, dan healer
diadaptasi dari definisi resmi Playwright Test Agents
(`npx playwright init-agents --loop=opencode`), jadi jalur OpenCode
punya titik mulai yang sama.

Tradeoff jujurnya: model gratis dan lokal lebih sering gagal di tool
loop panjang dan kuotanya bisa memotong siklus. Itu dicatat sebagai
evidence, bukan disembunyikan.
