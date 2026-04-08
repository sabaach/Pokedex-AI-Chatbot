# 🖼️ Wireframe — Agentic Pokedex Assistant UI

| Field            | Detail                                  |
| ---------------- | --------------------------------------- |
| **Dokumen**      | UI Wireframe v1.0                       |
| **Tanggal**      | 8 April 2026                            |
| **Status**       | Draft                                   |
| **Referensi**    | [initial-prd.md](./initial-prd.md)      |

---

## 1. Filosofi Desain

Antarmuka Agentic Pokedex dirancang dengan prinsip **"Transparansi Agentic"** — pengguna tidak hanya mendapat jawaban, tetapi juga bisa **melihat bagaimana asisten berpikir**. Ini dicapai dengan memisahkan UI menjadi dua area utama:

| Area | Fungsi |
|---|---|
| **Chat Panel** (kiri) | Interaksi utama tanya-jawab, tempat pengguna mengetik pertanyaan dan menerima jawaban |
| **Reasoning Trace Panel** (kanan) | Panel yang menampilkan jejak penalaran lengkap: langkah-langkah yang diambil asisten, sumber data yang diakses, dan keputusan yang dibuat |

---

## 2. Layout Utama — Desktop (Split View)

Layout default menampilkan chat di kiri (~60% lebar) dan reasoning trace di kanan (~40% lebar).

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  ⚡ Agentic Pokedex                                     [🔍 Search] [⚙️ Settings]  │
├────────────────────────────────────────────┬────────────────────────────────────────┤
│                                            │                                        │
│           💬 CHAT PANEL                    │       🧠 REASONING TRACE               │
│                                            │                                        │
│  ┌──────────────────────────────────────┐  │  ┌────────────────────────────────────┐│
│  │ 🤖 Selamat datang di Agentic        │  │  │  Belum ada pertanyaan.             ││
│  │    Pokedex! Tanyakan apa saja       │  │  │                                    ││
│  │    tentang dunia Pokemon. 🎮        │  │  │  Ajukan pertanyaan untuk melihat   ││
│  │                                      │  │  │  bagaimana saya berpikir!          ││
│  └──────────────────────────────────────┘  │  │                                    ││
│                                            │  └────────────────────────────────────┘│
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│                                            │                                        │
│  ┌──────────────────────────────────┐      │                                        │
│  │ Tanyakan sesuatu tentang Pokemon │ [➤]  │             [Toggle Panel ◧]           │
│  └──────────────────────────────────┘      │                                        │
└────────────────────────────────────────────┴────────────────────────────────────────┘
```

---

## 3. Alur Interaksi — Contoh Pertanyaan Level 1 (Factual)

**Query:** *"Berapa base stats Pikachu?"*

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  ⚡ Agentic Pokedex                                     [🔍 Search] [⚙️ Settings]  │
├────────────────────────────────────────────┬────────────────────────────────────────┤
│                                            │                                        │
│           💬 CHAT PANEL                    │       🧠 REASONING TRACE               │
│                                            │                                        │
│  ┌──────────────────────────────────────┐  │  ┌────────────────────────────────────┐│
│  │ 🤖 Selamat datang di Agentic        │  │  │  📋 Query: "Berapa base stats     ││
│  │    Pokedex! Tanyakan apa saja       │  │  │           Pikachu?"               ││
│  │    tentang dunia Pokemon. 🎮        │  │  │                                    ││
│  └──────────────────────────────────────┘  │  │  ─── Step 1: Intent ────────────── ││
│                                            │  │  🏷️  Classified: Level 1 (Factual) ││
│  ┌──────────────────────────────────────┐  │  │  ⏱️  2ms                           ││
│  │ 👤 Berapa base stats Pikachu?       │  │  │                                    ││
│  └──────────────────────────────────────┘  │  │  ─── Step 2: Data Fetch ────────── ││
│                                            │  │  🔌 Source: PokeAPI                ││
│  ┌──────────────────────────────────────┐  │  │  📡 GET /pokemon/pikachu           ││
│  │ 🤖 Berikut base stats Pikachu:      │  │  │  ✅ Status: 200 OK                 ││
│  │                                      │  │  │  ⏱️  120ms                         ││
│  │  Pokemon: Pikachu (#025)            │  │  │  💾 Cache: MISS → Stored           ││
│  │  Type: Electric ⚡                  │  │  │                                    ││
│  │                                      │  │  │  ─── Step 3: Format ───────────── ││
│  │  ┌────────────┬───────┐             │  │  │  📊 Output: Table format           ││
│  │  │ Stat       │ Value │             │  │  │  📝 Template: stat_card            ││
│  │  ├────────────┼───────┤             │  │  │  ⏱️  5ms                            ││
│  │  │ HP         │  35   │             │  │  │                                    ││
│  │  │ Attack     │  55   │             │  │  │  ─── Summary ───────────────────── ││
│  │  │ Defense    │  40   │             │  │  │  ⏱️  Total: 127ms                   ││
│  │  │ Sp. Atk    │  50   │             │  │  │  🔌 API Calls: 1                   ││
│  │  │ Sp. Def    │  50   │             │  │  │  📄 RAG Chunks: 0                  ││
│  │  │ Speed      │  90   │             │  │  │  🎯 Confidence: 99%                ││
│  │  │ Total      │  320  │             │  │  │                                    ││
│  │  └────────────┴───────┘             │  │  └────────────────────────────────────┘│
│  └──────────────────────────────────────┘  │                                        │
│                                            │                                        │
│  ┌──────────────────────────────────┐      │                                        │
│  │ Tanyakan sesuatu tentang Pokemon │ [➤]  │             [Toggle Panel ◧]           │
│  └──────────────────────────────────┘      │                                        │
└────────────────────────────────────────────┴────────────────────────────────────────┘
```

---

## 4. Alur Interaksi — Contoh Pertanyaan Level 3 (Vibe-Based)

**Query:** *"Pokemon yang cocok buat tim ninja"*

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  ⚡ Agentic Pokedex                                     [🔍 Search] [⚙️ Settings]  │
├────────────────────────────────────────────┬────────────────────────────────────────┤
│                                            │                                        │
│           💬 CHAT PANEL                    │       🧠 REASONING TRACE               │
│                                            │                                        │
│  ┌──────────────────────────────────────┐  │  ┌────────────────────────────────────┐│
│  │ 👤 Pokemon yang cocok buat tim      │  │  │  📋 Query: "Pokemon yang cocok    ││
│  │    ninja                            │  │  │           buat tim ninja"          ││
│  └──────────────────────────────────────┘  │  │                                    ││
│                                            │  │  ─── Step 1: Intent ────────────── ││
│  ┌──────────────────────────────────────┐  │  │  🏷️  Classified: Level 3           ││
│  │ 🤖 Berikut rekomendasi Pokemon      │  │  │      (Vibe-Based)                  ││
│  │    untuk tim ninja kamu! 🥷          │  │  │  💡 Keywords: ninja, stealth,     ││
│  │                                      │  │  │     dark, fast, agile             ││
│  │  1. 🐸 Greninja                     │  │  │  ⏱️  15ms                          ││
│  │     Tipe: Water/Dark                │  │  │                                    ││
│  │     "Ninja Pokemon sejati.          │  │  │  ─── Step 2: Semantic Search ───── ││
│  │      Desain & lore berbasis         │  │  │  🔍 Vector query: "ninja pokemon   ││
│  │      shinobi Jepang."              │  │  │     stealth shadow fast"           ││
│  │                                      │  │  │  📄 Retrieved 8 chunks            ││
│  │  2. 🦎 Ninjask                      │  │  │  📊 Top relevance: 0.92           ││
│  │     Tipe: Bug/Flying                │  │  │  ⏱️  340ms                         ││
│  │     "Speed tertinggi + ability      │  │  │                                    ││
│  │      Speed Boost. Master of         │  │  │  ─── Step 3: API Enrichment ────── ││
│  │      evasion."                      │  │  │  🔌 PokeAPI: 5 calls              ││
│  │                                      │  │  │  📡 /pokemon/greninja ✅           ││
│  │  3. 🐍 Accelgor                     │  │  │  📡 /pokemon/ninjask ✅            ││
│  │     Tipe: Bug                       │  │  │  📡 /pokemon/accelgor ✅           ││
│  │     "Kecepatan luar biasa,          │  │  │  📡 /pokemon/weavile ✅            ││
│  │      shell-nya dilepas agar         │  │  │  📡 /pokemon/shedinja ✅           ││
│  │      lebih agile."                  │  │  │  ⏱️  580ms                         ││
│  │                                      │  │  │  💾 Cache: 2 HIT, 3 MISS          ││
│  │  4. 🐺 Weavile                      │  │  │                                    ││
│  │     Tipe: Dark/Ice                  │  │  │  ─── Step 4: Reasoning ──────────  ││
│  │     "Gerakan cepat & koordinasi     │  │  │  🧠 Ranking criteria:              ││
│  │      tim dalam kelompok."           │  │  │     - Name/lore match: 40%         ││
│  │                                      │  │  │     - Speed stat: 30%             ││
│  │  5. 👻 Shedinja                     │  │  │     - Type Dark/Ghost: 20%         ││
│  │     Tipe: Bug/Ghost                 │  │  │     - Ability fit: 10%             ││
│  │     "Wonder Guard — hanya bisa      │  │  │  ⏱️  25ms                          ││
│  │      dihit serangan super           │  │  │                                    ││
│  │      effective. True shadow         │  │  │  ─── Summary ───────────────────── ││
│  │      warrior."                      │  │  │  ⏱️  Total: 960ms                  ││
│  │                                      │  │  │  🔌 API Calls: 5                  ││
│  └──────────────────────────────────────┘  │  │  📄 RAG Chunks: 8                 ││
│                                            │  │  🎯 Confidence: 78%               ││
│  ┌──────────────────────────────────┐      │  └────────────────────────────────────┘│
│  │ Tanyakan sesuatu tentang Pokemon │ [➤]  │             [Toggle Panel ◧]           │
│  └──────────────────────────────────┘      │                                        │
└────────────────────────────────────────────┴────────────────────────────────────────┘
```

---

## 5. Alur Interaksi — Contoh Pertanyaan Level 4 (Lore Mendalam)

**Query:** *"Ceritakan lore di balik Mimikyu, kenapa dia pakai kostum Pikachu?"*

```
┌─────────────────────────────────────────────────────────────────────────────────────┐
│  ⚡ Agentic Pokedex                                     [🔍 Search] [⚙️ Settings]  │
├────────────────────────────────────────────┬────────────────────────────────────────┤
│                                            │                                        │
│           💬 CHAT PANEL                    │       🧠 REASONING TRACE               │
│                                            │                                        │
│  ┌──────────────────────────────────────┐  │  ┌────────────────────────────────────┐│
│  │ 👤 Ceritakan lore di balik Mimikyu, │  │  │  📋 Query: "Ceritakan lore di     ││
│  │    kenapa dia pakai kostum Pikachu?  │  │  │   balik Mimikyu, kenapa dia       ││
│  └──────────────────────────────────────┘  │  │   pakai kostum Pikachu?"          ││
│                                            │  │                                    ││
│  ┌──────────────────────────────────────┐  │  │  ─── Step 1: Intent ────────────── ││
│  │ 🤖 Mimikyu dan Kostum Pikachu 🎭    │  │  │  🏷️  Classified: Level 4 (Lore)   ││
│  │                                      │  │  │  💡 Entities: Mimikyu, Pikachu    ││
│  │  Mimikyu adalah salah satu Pokemon   │  │  │  🔑 Topic: origin, disguise       ││
│  │  paling tragis di seluruh franchise. │  │  │  ⏱️  18ms                          ││
│  │                                      │  │  │                                    ││
│  │  📖 Asal-usul Kostum               │  │  │  ─── Step 2: RAG Retrieval ─────── ││
│  │  Mimikyu adalah Pokemon Ghost/Fairy  │  │  │  🔍 Query 1: "Mimikyu origin      ││
│  │  yang diperkenalkan di Generasi 7    │  │  │     lore disguise"                ││
│  │  (Sun & Moon). Wujud aslinya tidak   │  │  │  📄 5 chunks retrieved             ││
│  │  pernah terlihat — konon siapa pun   │  │  │  📊 Top score: 0.94               ││
│  │  yang melihat wujud aslinya akan     │  │  │                                    ││
│  │  meninggal karena shock.             │  │  │  🔍 Query 2: "Mimikyu Pikachu     ││
│  │                                      │  │  │     relationship popularity"       ││
│  │  Mimikyu memilih menyamar sebagai    │  │  │  📄 3 chunks retrieved             ││
│  │  Pikachu karena satu alasan          │  │  │  📊 Top score: 0.87               ││
│  │  sederhana: Pikachu adalah Pokemon   │  │  │  ⏱️  720ms                         ││
│  │  paling populer dan dicintai. Dengan │  │  │                                    ││
│  │  meniru Pikachu, Mimikyu berharap    │  │  │  ─── Step 3: API Enrichment ────── ││
│  │  bisa mendapat teman dan kasih       │  │  │  🔌 PokeAPI: 2 calls              ││
│  │  sayang yang sama.                   │  │  │  📡 /pokemon-species/mimikyu ✅    ││
│  │                                      │  │  │  📡 /pokemon/mimikyu ✅            ││
│  │  💔 Sisi Tragis                     │  │  │  📝 Extracted: flavor_text entries ││
│  │  Deskripsi Pokedex dari berbagai     │  │  │     from Sun, Moon, USUM, SwSh    ││
│  │  game menceritakan kisah sedih:      │  │  │  ⏱️  250ms                         ││
│  │                                      │  │  │                                    ││
│  │  • Sun: "Kesepiannya yang sangat     │  │  │  ─── Step 4: Cross-Reference ──── ││
│  │    dalam membuatnya meniru           │  │  │  🔗 Merged: 8 RAG chunks +        ││
│  │    penampilan Pikachu."              │  │  │     4 Pokedex flavor texts         ││
│  │                                      │  │  │  🧩 Dedup: 2 overlapping facts    ││
│  │  • Moon: "Seorang peneliti yang      │  │  │     removed                        ││
│  │    mengintip di balik kain           │  │  │  ⏱️  45ms                          ││
│  │    penyamarannya meninggal karena    │  │  │                                    ││
│  │    guncangan misterius."             │  │  │  ─── Step 5: Synthesis ──────────  ││
│  │                                      │  │  │  📝 Format: Narrative + quotes    ││
│  │  🌟 Penerimaan Budaya              │  │  │  🎨 Tone: storytelling, empathetic ││
│  │  Meskipun tragis, Mimikyu menjadi    │  │  │  📏 Length: ~300 words             ││
│  │  salah satu Pokemon paling populer   │  │  │  ⏱️  180ms                         ││
│  │  di Gen 7, justru karena backstory   │  │  │                                    ││
│  │  yang menyentuh ini.                 │  │  │  ─── Sources ───────────────────── ││
│  │                                      │  │  │  📚 bulbapedia/mimikyu_lore        ││
│  │  Sumber: Bulbapedia, Pokédex S/M     │  │  │  📚 bulbapedia/ghost_pokemon       ││
│  └──────────────────────────────────────┘  │  │  📚 pokeapi/pokemon-species/778    ││
│                                            │  │                                    ││
│  ┌──────────────────────────────────┐      │  │  ─── Summary ───────────────────── ││
│  │ Tanyakan sesuatu tentang Pokemon │ [➤]  │  │  ⏱️  Total: 1213ms                ││
│  └──────────────────────────────────┘      │  │  🔌 API Calls: 2                  ││
│                                            │  │  📄 RAG Chunks: 8                 ││
│                                            │  │  🎯 Confidence: 91%               ││
│                                            │  └────────────────────────────────────┘│
│                                            │             [Toggle Panel ◧]           │
└────────────────────────────────────────────┴────────────────────────────────────────┘
```

---

## 6. Layout Mobile — Dengan Toggle Reasoning

Pada layar kecil (mobile), Reasoning Trace disembunyikan secara default dan bisa ditampilkan melalui **tab toggle** di bagian bawah.

### 6.1 Mobile — Chat View (Default)

```
┌─────────────────────────────────┐
│  ⚡ Agentic Pokedex        [⚙️] │
├─────────────────────────────────┤
│                                 │
│  ┌───────────────────────────┐  │
│  │ 🤖 Selamat datang di      │  │
│  │    Agentic Pokedex!       │  │
│  └───────────────────────────┘  │
│                                 │
│  ┌───────────────────────────┐  │
│  │ 👤 Tipe Charizard apa?    │  │
│  └───────────────────────────┘  │
│                                 │
│  ┌───────────────────────────┐  │
│  │ 🤖 Charizard memiliki     │  │
│  │    dual type:             │  │
│  │                           │  │
│  │    🔥 Fire / 🐉 Flying    │  │
│  │                           │  │
│  │    Catatan: Meski terlihat│  │
│  │    seperti Dragon, tipe   │  │
│  │    utama Charizard adalah │  │
│  │    Fire/Flying sejak      │  │
│  │    Gen 1.                 │  │
│  └───────────────────────────┘  │
│                                 │
│  ┌───────────────────────┐      │
│  │ Ketik pertanyaan...   │ [➤]  │
│  └───────────────────────┘      │
├─────────────────────────────────┤
│    [💬 Chat]    [🧠 Reasoning]  │
└─────────────────────────────────┘
```

### 6.2 Mobile — Reasoning Trace View (Toggle Aktif)

```
┌─────────────────────────────────┐
│  ⚡ Agentic Pokedex        [⚙️] │
├─────────────────────────────────┤
│                                 │
│  🧠 REASONING TRACE            │
│  Query: "Tipe Charizard apa?"   │
│                                 │
│  ─── Step 1: Intent ──────────  │
│  🏷️  Level 1 (Factual)          │
│  ⏱️  3ms                        │
│                                 │
│  ─── Step 2: Data Fetch ──────  │
│  🔌 Source: PokeAPI             │
│  📡 GET /pokemon/charizard      │
│  ✅ Status: 200 OK              │
│  💾 Cache: HIT                  │
│  ⏱️  8ms (from cache)           │
│                                 │
│  ─── Step 3: Format ──────────  │
│  📊 Output: Inline text         │
│  📝 Template: type_card         │
│  ⏱️  3ms                        │
│                                 │
│  ─── Summary ─────────────────  │
│  ⏱️  Total: 14ms                │
│  🔌 API Calls: 1               │
│  📄 RAG Chunks: 0              │
│  🎯 Confidence: 99%            │
│                                 │
├─────────────────────────────────┤
│    [💬 Chat]    [🧠 Reasoning]  │
└─────────────────────────────────┘
```

---

## 7. Komponen UI Detail

### 7.1 Header Bar

```
┌─────────────────────────────────────────────────────────────────┐
│  ⚡ Agentic Pokedex                         [🔍 Search] [⚙️]   │
└─────────────────────────────────────────────────────────────────┘
     │                                           │         │
     └─ Logo + nama app                          │         └─ Settings:
        (klik = reset chat)                      │            - Theme (dark/light)
                                                 │            - Bahasa (ID/EN)
                                                 │            - Panel layout
                                                 └─ Quick search:
                                                    ketik nama Pokemon
                                                    untuk langsung lookup
```

### 7.2 Chat Input Area

```
┌────────────────────────────────────────────────────────────┐
│                                                            │
│  ┌──────────────────────────────────────────────────┐      │
│  │ 💬 Tanyakan sesuatu tentang Pokemon...           │ [➤]  │
│  └──────────────────────────────────────────────────┘      │
│                                                            │
│    [🎲 Random]  [📊 Compare]  [📖 Lore]  [🎨 Vibe]        │
│                                                            │
└────────────────────────────────────────────────────────────┘
         │                          │
         └─ Text input area         └─ Quick action chips:
            + Enter to send            auto-fill prompt template
            + Auto-suggest             sesuai jenis pertanyaan
              nama Pokemon
```

**Quick Action Chips** memberikan template pertanyaan:

| Chip | Template yang di-generate |
|---|---|
| 🎲 Random | *"Ceritakan fakta menarik tentang [random Pokemon]"* |
| 📊 Compare | *"Bandingkan [___] vs [___]"* |
| 📖 Lore | *"Ceritakan lore di balik [___]"* |
| 🎨 Vibe | *"Pokemon yang vibes-nya [___]"* |

### 7.3 Chat Bubble — User

```
                          ┌───────────────────────────────┐
                          │ 👤 Berapa base stats Pikachu? │
                          └───────────────────────────────┘
```

- Tampilan rata kanan
- Warna background: accent color (biru/ungu gelap)
- Teks putih

### 7.4 Chat Bubble — Assistant

```
┌──────────────────────────────────────────────┐
│ 🤖 Berikut base stats Pikachu:               │
│                                              │
│  ┌────────────┬───────┐                      │
│  │ Stat       │ Value │                      │
│  ├────────────┼───────┤                      │
│  │ HP         │  35   │                      │
│  │ Attack     │  55   │                      │
│  │ ...        │  ...  │                      │
│  └────────────┴───────┘                      │
│                                              │
│  [📋 Copy]  [🔗 Sources]  [🧠 Show Trace]    │
└──────────────────────────────────────────────┘
```

- Tampilan rata kiri
- Warna background: surface color (gelap tapi lebih terang dari bg)
- Bisa mengandung: teks, tabel, list, stat bars
- Footer actions: copy, lihat sumber, show/highlight trace

### 7.5 Reasoning Trace Panel — Anatomy

```
┌────────────────────────────────────────┐
│  🧠 REASONING TRACE                   │
│  ────────────────────────────────────  │
│                                        │
│  📋 Query                              │
│  "Pertanyaan user ditampilkan di sini" │
│                                        │
│  ─── Step N: [Nama Step] ──────────── │
│  │                                     │
│  │  [Icon] Label: Value                │
│  │  [Icon] Label: Value                │
│  │  ⏱️  Durasi step                    │
│  │                                     │
│  ─── ... (steps lainnya) ──────────── │
│                                        │
│  ─── Summary ───────────────────────  │
│  ⏱️  Total waktu                       │
│  🔌 Jumlah API calls                  │
│  📄 Jumlah RAG chunks                 │
│  🎯 Confidence score                  │
│                                        │
│  ─── Sources ───────────────────────  │
│  📚 source_1                           │
│  📚 source_2                           │
│  📚 source_3                           │
│                                        │
└────────────────────────────────────────┘
```

#### Jenis Step yang Mungkin Muncul:

| Step | Kapan Muncul | Info yang Ditampilkan |
|---|---|---|
| **Intent Classification** | Selalu | Level (1–4), keywords, confidence |
| **PokeAPI Call** | Level 1–3 | Endpoint, status, cache hit/miss, latency |
| **Semantic Search** | Level 3–4 | Vector query, chunks retrieved, top score |
| **RAG Retrieval** | Level 4 | Multi-query, chunks, dedup info |
| **Cross-Reference** | Level 2–4 | Sources merged, conflicts resolved |
| **Reasoning/Ranking** | Level 3 | Criteria weights, scoring |
| **Synthesis** | Level 3–4 | Format chosen, tone, target length |

### 7.6 Loading State — Thinking Animation

Saat asisten sedang memproses, tampilkan animasi langkah-langkah secara real-time di panel reasoning:

```
┌────────────────────────────────┬────────────────────────────────┐
│                                │                                │
│  ┌──────────────────────────┐  │  🧠 REASONING TRACE           │
│  │ 👤 Apa hubungan Arceus   │  │                                │
│  │    dengan Creation Trio? │  │  ─── Step 1: Intent ✅ ────── │
│  └──────────────────────────┘  │  🏷️  Level 4 (Lore)            │
│                                │                                │
│  ┌──────────────────────────┐  │  ─── Step 2: RAG ✅ ────────  │
│  │ 🤖 ●●● Sedang berpikir  │  │  📄 6 chunks retrieved         │
│  │                          │  │                                │
│  │  ░░░░░░░░░░░░            │  │  ─── Step 3: API ⏳ ────────  │
│  │  Mengambil data dari     │  │  📡 /pokemon-species/arceus    │
│  │  PokeAPI...              │  │  ⏳ Loading...                 │
│  └──────────────────────────┘  │                                │
│                                │                                │
└────────────────────────────────┴────────────────────────────────┘
```

**Status Icons per Step:**

| Icon | Status |
|---|---|
| ⏳ | Sedang diproses |
| ✅ | Selesai sukses |
| ❌ | Gagal (dengan fallback info) |
| ⏭️ | Di-skip (tidak diperlukan) |

---

## 8. State & Edge Cases

### 8.1 Empty State (Pertama Kali Buka)

```
┌────────────────────────────────┬────────────────────────────────┐
│                                │                                │
│     ⚡ Agentic Pokedex         │  🧠 REASONING TRACE            │
│                                │                                │
│     Selamat datang, Trainer!   │  ┌────────────────────────┐    │
│                                │  │                        │    │
│     Coba tanyakan:             │  │   Belum ada query.     │    │
│                                │  │                        │    │
│     💡 "Siapa Pokemon tipe     │  │   Tanyakan sesuatu     │    │
│        Dragon terkuat?"        │  │   untuk melihat        │    │
│                                │  │   bagaimana saya       │    │
│     💡 "Ceritakan lore         │  │   berpikir! 🧠         │    │
│        Mewtwo"                 │  │                        │    │
│                                │  └────────────────────────┘    │
│     💡 "Pokemon yang vibes-    │                                │
│        nya kayak samurai"      │                                │
│                                │                                │
└────────────────────────────────┴────────────────────────────────┘
```

### 8.2 Error State — API Failure

```
┌────────────────────────────────┬────────────────────────────────┐
│                                │                                │
│  ┌──────────────────────────┐  │  ─── Step 2: API ❌ ────────  │
│  │ 🤖 Maaf, saya tidak bisa │  │  📡 GET /pokemon/pikachu      │
│  │    mengambil data stats   │  │  ❌ Status: 503 Unavailable   │
│  │    saat ini. PokeAPI      │  │  🔄 Retry 1/3: Failed        │
│  │    sedang tidak tersedia. │  │  🔄 Retry 2/3: Failed        │
│  │                           │  │  🔄 Retry 3/3: Failed        │
│  │    Coba lagi nanti, atau  │  │                                │
│  │    tanyakan pertanyaan    │  │  💡 Fallback: Menggunakan     │
│  │    tentang lore yang      │  │     cached data (2 hari lalu) │
│  │    bisa saya jawab dari   │  │                                │
│  │    data lokal! 😊         │  │                                │
│  └──────────────────────────┘  │                                │
│                                │                                │
└────────────────────────────────┴────────────────────────────────┘
```

### 8.3 Low Confidence Warning

```
┌────────────────────────────────┬────────────────────────────────┐
│                                │                                │
│  ┌──────────────────────────┐  │  ─── Summary ─────────────── │
│  │ 🤖 Berdasarkan informasi │  │  ⏱️  Total: 2340ms           │
│  │    yang saya punya:      │  │  🔌 API Calls: 3             │
│  │                           │  │  📄 RAG Chunks: 2            │
│  │    [jawaban...]           │  │  🎯 Confidence: 45%          │
│  │                           │  │                               │
│  │    ⚠️ Catatan: Saya tidak │  │  ⚠️ LOW CONFIDENCE            │
│  │    100% yakin dengan      │  │  Alasan: hanya 2 chunk       │
│  │    jawaban ini karena     │  │  relevan ditemukan di corpus. │
│  │    data lore yang saya    │  │  Topik mungkin di luar        │
│  │    miliki terbatas untuk  │  │  cakupan 50-100 halaman       │
│  │    topik ini.             │  │  yang di-scrape.              │
│  └──────────────────────────┘  │                                │
│                                │                                │
└────────────────────────────────┴────────────────────────────────┘
```

---

## 9. Interaksi Reasoning Panel

### 9.1 Toggle Behavior

| Platform | Default State | Toggle Mechanism |
|---|---|---|
| **Desktop** | Panel terbuka (split view) | Tombol `[Toggle Panel ◧]` di pojok kanan bawah |
| **Tablet** | Panel tertutup | Swipe dari kanan atau tombol toggle |
| **Mobile** | Panel tertutup | Tab bar di bawah: `[💬 Chat]` / `[🧠 Reasoning]` |

### 9.2 Step Expansion

Setiap step di Reasoning Trace bisa **di-expand/collapse**:

```
─── Step 2: Semantic Search ──── [▼ Expand]

    (klik expand)

─── Step 2: Semantic Search ──── [▲ Collapse]
    🔍 Vector query: "ninja pokemon stealth"
    📄 Chunk 1: "Greninja is based on..."    [0.94]
    📄 Chunk 2: "Ninjask, the Ninja Pok..."  [0.89]
    📄 Chunk 3: "Accelgor sheds its she..."  [0.82]
    📄 Chunk 4: "Weavile hunt in packs..."   [0.78]
    📄 Chunk 5: "Shedinja is said to..."     [0.71]
    ⏱️  340ms
```

### 9.3 Source Link

Item di bagian Sources bisa diklik untuk melihat snippet asli:

```
─── Sources ─────────────────────
📚 bulbapedia/mimikyu_lore       [👁️ Preview]
    ┌─────────────────────────────────────┐
    │ "Mimikyu is a small Pokémon whose   │
    │ body is almost entirely hidden       │
    │ under a rag. Its actual appearance   │
    │ is unknown. A scholar who saw what   │
    │ was under its rag was overcome..."   │
    └─────────────────────────────────────┘
```

---

## 10. Peta Warna & Visual Guide

### 10.1 Color Tokens (Dark Theme Default)

```
┌─────────────────────────────────────────────────────┐
│  COLOR TOKENS                                       │
│                                                     │
│  Background App       ██████  #0F0F1A  (deep navy)  │
│  Surface (cards)      ██████  #1A1A2E  (dark purple) │
│  Surface Hover        ██████  #232340  (hover state)  │
│  Chat Bubble User     ██████  #3B3B8A  (indigo)      │
│  Chat Bubble Bot      ██████  #1E1E38  (soft navy)   │
│  Reasoning Panel BG   ██████  #141425  (darker)      │
│  Accent Primary       ██████  #FFD700  (pokemon gold) │
│  Accent Secondary     ██████  #EE4035  (pokeball red) │
│  Text Primary         ██████  #E8E8F0  (off-white)   │
│  Text Secondary       ██████  #9090B0  (muted)       │
│  Success              ██████  #4ADE80  (green)       │
│  Warning              ██████  #FBBF24  (amber)       │
│  Error                ██████  #F87171  (red)         │
│  Step Connector       ██████  #3B3B6B  (line color)  │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### 10.2 Typography

```
┌─────────────────────────────────────────────────────┐
│  TYPOGRAPHY                                         │
│                                                     │
│  Font Family:     "Inter", sans-serif               │
│  Heading (H1):    24px / Bold / Letter-spacing -1%  │
│  Heading (H2):    18px / Semibold                   │
│  Body Text:       14px / Regular / Line-height 1.6  │
│  Chat Text:       15px / Regular                    │
│  Mono (trace):    13px / "JetBrains Mono"           │
│  Caption:         12px / Regular / Text Secondary   │
│                                                     │
└─────────────────────────────────────────────────────┘
```

---

## 11. Ringkasan Komponen

| # | Komponen | Deskripsi | Prioritas |
|---|---|---|---|
| 1 | **Header Bar** | Logo, search, settings | P0 |
| 2 | **Chat Panel** | Area percakapan utama dengan auto-scroll | P0 |
| 3 | **Chat Input** | Text field + send button + quick action chips | P0 |
| 4 | **Chat Bubble (User)** | Bubble pesan dari user | P0 |
| 5 | **Chat Bubble (Bot)** | Bubble pesan dari asisten, mendukung rich content | P0 |
| 6 | **Reasoning Trace Panel** | Panel jejak penalaran dengan langkah-langkah | P0 |
| 7 | **Step Card** | Card per langkah reasoning (expandable) | P0 |
| 8 | **Loading/Thinking State** | Animasi real-time saat memproses | P1 |
| 9 | **Quick Action Chips** | Template pertanyaan cepat | P1 |
| 10 | **Source Preview** | Popup snippet dari sumber data | P2 |
| 11 | **Empty State** | Tampilan awal dengan contoh pertanyaan | P1 |
| 12 | **Error State** | Tampilan saat API gagal | P0 |
| 13 | **Mobile Tab Bar** | Toggle Chat ↔ Reasoning di mobile | P1 |

---

## 12. Referensi Desain

Wireframe ini terinspirasi oleh:

- **ChatGPT / Claude UI** — Untuk pola chat interface yang familiar
- **Langsmith Trace View** — Untuk konsep reasoning trace yang transparan
- **Vercel AI SDK Playground** — Untuk panel split chat + metadata

---

*Wireframe ini adalah panduan visual awal. Detail implementasi (animasi, transisi, exact spacing) akan ditentukan di fase desain high-fidelity.*
