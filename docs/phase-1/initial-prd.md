# 📋 Product Requirement Document (PRD)
## Agentic Pokedex Assistant — Phase 1

| Field            | Detail                                  |
| ---------------- | --------------------------------------- |
| **Dokumen**      | Initial PRD v1.0                        |
| **Tanggal**      | 8 April 2026                            |
| **Status**       | Draft                                   |
| **Penulis**      | Tim Engineering                         |

---

## 1. Ringkasan Eksekutif

Agentic Pokedex adalah asisten AI cerdas yang mampu menjawab **segala jenis pertanyaan** seputar dunia Pokemon — mulai dari statistik pertarungan sederhana hingga lore mendalam dan trivia yang tersebar di berbagai sumber. Asisten ini menggabungkan dua sumber data utama: **PokeAPI** untuk data terstruktur dan **Bulbapedia** untuk informasi naratif dan lore, lalu menggunakan kemampuan agentic (otonom, multi-langkah) untuk merangkai jawaban yang akurat, kontekstual, dan engaging.

---

## 2. Latar Belakang & Motivasi

### 2.1 Masalah yang Dihadapi

Saat ini, pengguna yang ingin mempelajari Pokemon harus:

- **Berpindah-pindah sumber** — Mengecek PokeAPI/Serebii untuk stats, Bulbapedia untuk lore, dan forum untuk opini.
- **Menafsirkan data mentah** — PokeAPI mengembalikan JSON terstruktur yang tidak user-friendly.
- **Melakukan pencarian samar secara manual** — Pertanyaan seperti *"Pokemon mana yang vibes-nya kayak ksatria gelap?"* tidak bisa dijawab oleh database konvensional.

### 2.2 Peluang

Dengan menggabungkan data terstruktur (stats, tipe, evolusi) dan data tidak terstruktur (deskripsi, lore, trivia), kita bisa membangun asisten yang benar-benar **memahami** dunia Pokemon — bukan sekadar *look-up tool*.

---

## 3. Target Pengguna (User Personas)

### 🎮 Persona 1: Casual Fan ("Dex Browser")

| Atribut         | Detail                                                         |
| --------------- | -------------------------------------------------------------- |
| **Profil**      | Penggemar kasual, pernah main game/menonton anime              |
| **Kebutuhan**   | Jawaban cepat: tipe, evolusi, stats dasar                      |
| **Contoh Query**| *"Pikachu evolusi jadi apa?"*, *"Tipe Charizard apa?"*         |
| **Ekspektasi**  | Jawaban instan, ringkas, dan mudah dipahami                    |

### 🏆 Persona 2: Competitive Player ("Meta Hunter")

| Atribut         | Detail                                                         |
| --------------- | -------------------------------------------------------------- |
| **Profil**      | Pemain kompetitif yang butuh data akurat untuk team building    |
| **Kebutuhan**   | Stats detail, perbandingan, moveset, ability info               |
| **Contoh Query**| *"Bandingkan base stats Garchomp vs Dragonite"*, *"Pokemon tipe Ground dengan Speed tertinggi?"* |
| **Ekspektasi**  | Data numerik akurat, tabel perbandingan, insight strategis     |

### 📖 Persona 3: Lore Enthusiast ("Story Seeker")

| Atribut         | Detail                                                         |
| --------------- | -------------------------------------------------------------- |
| **Profil**      | Penggemar dunia/universe Pokemon, suka backstory dan trivia     |
| **Kebutuhan**   | Cerita origin, koneksi antar-Pokemon, trivia menarik           |
| **Contoh Query**| *"Apa hubungan Lugia dengan trio Legendary Birds?"*, *"Ceritakan lore di balik Mimikyu"* |
| **Ekspektasi**  | Jawaban naratif, detail, dengan konteks yang kaya              |

### 🎨 Persona 4: Vibe Searcher ("Mood Explorer")

| Atribut         | Detail                                                         |
| --------------- | -------------------------------------------------------------- |
| **Profil**      | Pengguna yang mencari Pokemon berdasarkan *feel* atau estetika  |
| **Kebutuhan**   | Rekomendasi berdasarkan deskripsi samar atau mood              |
| **Contoh Query**| *"Pokemon yang vibes-nya misterius dan gelap"*, *"Kasih aku Pokemon yang cocok buat wizard team"* |
| **Ekspektasi**  | Rekomendasi kreatif dengan penjelasan mengapa cocok            |

---

## 4. Jenis Pertanyaan yang Ditangani

Asisten harus mampu menangani **spektrum pertanyaan** dari yang paling terstruktur hingga paling ambigu:

### 4.1 Level 1 — Factual Lookup (Sederhana)

Pertanyaan dengan jawaban pasti yang bisa dijawab langsung dari data terstruktur.

| Contoh Query | Sumber Data | Strategi |
|---|---|---|
| *"Berapa base HP Snorlax?"* | PokeAPI `/pokemon/snorlax` | Direct API call → format jawaban |
| *"Tipe Bulbasaur apa?"* | PokeAPI `/pokemon/bulbasaur` | Direct API call → format jawaban |
| *"Charizard bisa belajar Flamethrower?"* | PokeAPI `/pokemon/charizard/moves` | Direct API call → filter + jawaban |

**Karakteristik:** Satu kali API call, jawaban definitif, format singkat.

### 4.2 Level 2 — Comparative & Analytical (Menengah)

Pertanyaan yang memerlukan pengambilan data dari beberapa sumber dan analisis ringan.

| Contoh Query | Sumber Data | Strategi |
|---|---|---|
| *"Bandingkan Vaporeon, Jolteon, dan Flareon"* | PokeAPI (3x call) | Multi-call → agregasi → tabel perbandingan |
| *"Pokemon tipe Fire dengan Defense tertinggi?"* | PokeAPI `/type/fire` + stats | Fetch list → sort → top results |
| *"Rantai evolusi Eevee lengkap?"* | PokeAPI `/evolution-chain` | Chain traversal → format visual |

**Karakteristik:** Multiple API calls, data aggregation, jawaban terstruktur (tabel/list).

### 4.3 Level 3 — Vibe-Based & Descriptive (Samar)

Pertanyaan tanpa jawaban pasti yang memerlukan interpretasi semantik.

| Contoh Query | Sumber Data | Strategi |
|---|---|---|
| *"Pokemon yang cocok buat tim ninja"* | Bulbapedia + PokeAPI | Semantic search lore → filter tipe → rekomendasi |
| *"Legendary paling menakutkan?"* | Bulbapedia descriptions | Semantic search deskripsi → ranking subjektif |
| *"Pokemon yang vibes-nya kayak musim gugur"* | Bulbapedia + PokeAPI | Interpretasi mood → match warna/tipe/habitat |

**Karakteristik:** Semantic search, interpretasi kreatif, jawaban naratif dengan justifikasi.

### 4.4 Level 4 — Lore & Trivia (Mendalam)

Pertanyaan yang memerlukan pengetahuan naratif mendalam dari sumber tidak terstruktur.

| Contoh Query | Sumber Data | Strategi |
|---|---|---|
| *"Ceritakan sejarah Perang Kalos"* | Bulbapedia (lore pages) | Retrieve relevant chunks → synthesize narrative |
| *"Apa hubungan Arceus dengan Creation Trio?"* | Bulbapedia (mythology) | Multi-page retrieval → cross-reference → narasi |
| *"Kenapa Cubone pakai tengkorak ibunya?"* | Bulbapedia (Pokédex entries) | Retrieve entries across games → compile + narasi |

**Karakteristik:** Deep retrieval dari corpus teks, sintesis naratif, jawaban panjang dan kontekstual.

---

## 5. Arsitektur Sumber Data

### 5.1 PokeAPI (Data Terstruktur)

| Aspek | Detail |
|---|---|
| **URL** | `https://pokeapi.co/api/v2/` |
| **Format** | REST API → JSON |
| **Cakupan** | Stats, tipe, ability, moves, evolution chains, species info |
| **Kelebihan** | Data akurat, real-time, terstruktur |
| **Keterbatasan** | Tidak ada narasi, lore, atau konteks cerita |
| **Strategi Akses** | Direct API calls dengan caching lokal untuk mengurangi latency |

**Endpoint Utama yang Digunakan:**

```
GET /pokemon/{id or name}         → Stats, tipe, ability, moves
GET /pokemon-species/{id or name} → Flavor text, habitat, generation
GET /evolution-chain/{id}         → Rantai evolusi lengkap
GET /type/{id or name}            → Daftar Pokemon per tipe
GET /ability/{id or name}         → Detail ability
GET /move/{id or name}            → Detail move
```

### 5.2 Bulbapedia (Data Tidak Terstruktur)

| Aspek | Detail |
|---|---|
| **URL** | `https://bulbapedia.bulbagarden.net/` |
| **Format** | HTML → di-scrape → plain text → chunked |
| **Cakupan** | 50–100 halaman lore, trivia, backstory, dan deskripsi naratif |
| **Kelebihan** | Kaya informasi naratif, cerita, dan konteks dunia |
| **Keterbatasan** | Tidak terstruktur, perlu pre-processing, bisa berubah |
| **Strategi Akses** | Pre-scrape → chunk → embed → simpan di vector store |

**Kategori Halaman yang Di-scrape (Target 50–100 halaman):**

| Kategori | Estimasi Halaman | Contoh |
|---|---|---|
| Legendary & Mythical Pokemon | 20–30 | Mewtwo, Arceus, Rayquaza, Lugia |
| Region Lore & History | 10–15 | Kanto, Johto, Sinnoh, Kalos |
| Major Story Events | 5–10 | Perang Kalos, Darkest Day |
| Popular Pokemon Lore | 15–25 | Gengar, Mimikyu, Cubone, Ditto |
| Game Mechanics Lore | 5–10 | Mega Evolution, Z-Moves, Dynamax |
| **Total** | **55–90 halaman** | |

### 5.3 Data Pipeline (Alur Data)

```
┌──────────────────────────────────────────────────────────────┐
│                      DATA INGESTION                          │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  PokeAPI ──► JSON Response ──► Cache Layer ──► Ready to Use  │
│                                                              │
│  Bulbapedia ──► HTML Scrape ──► Clean Text ──► Chunking      │
│                    ──► Embedding ──► Vector Store             │
│                                                              │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│                      QUERY HANDLING                          │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│  User Query ──► Intent Classification                        │
│       │                                                      │
│       ├── Factual? ──► PokeAPI call ──► Format ──► Response  │
│       │                                                      │
│       ├── Comparative? ──► Multi-API ──► Aggregate ──► Resp. │
│       │                                                      │
│       ├── Vibe-based? ──► Semantic Search + API ──► Response │
│       │                                                      │
│       └── Lore? ──► Vector Retrieval ──► Synthesize ──► Resp.│
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 6. Definisi Kesuksesan (Success Criteria)

### 6.1 Functional Success

| Kriteria | Target | Metrik |
|---|---|---|
| **Akurasi Faktual** | ≥ 95% untuk pertanyaan Level 1–2 | Spot-check terhadap data PokeAPI |
| **Relevansi Lore** | ≥ 80% jawaban dinilai relevan | Evaluasi manual pada 50 pertanyaan Level 3–4 |
| **Cakupan Pertanyaan** | Bisa menangani semua 4 level pertanyaan | Test suite per level |
| **Fallback Handling** | Memberikan respons jujur jika tidak tahu | Tidak ada halusinasi/jawaban asal |

### 6.2 Quality of Experience

| Kriteria | Target | Metrik |
|---|---|---|
| **Response Time** | < 5 detik untuk Level 1–2, < 15 detik untuk Level 3–4 | End-to-end latency measurement |
| **Tone & Personality** | Jawaban terasa ramah, engaging, dan "Pokemon-like" | Subjective quality review |
| **Format Jawaban** | Menggunakan format yang tepat (tabel, narasi, list) sesuai jenis pertanyaan | Manual review |
| **Bahasa** | Mendukung Bahasa Indonesia dan English | Bilingual test |

### 6.3 Technical Success

| Kriteria | Target | Metrik |
|---|---|---|
| **API Reliability** | ≥ 99% uptime saat PokeAPI available | Error rate monitoring |
| **Vector Search Recall** | ≥ 70% relevant chunks di top-5 results | Retrieval evaluation |
| **Caching Efficiency** | ≥ 60% cache hit rate setelah warm-up | Cache analytics |
| **Scraping Coverage** | 50–100 halaman Bulbapedia berhasil di-index | Scraping completion log |

---

## 7. Ruang Lingkup (Scope)

### 7.1 ✅ Dalam Scope (In-Scope)

| Fitur | Detail |
|---|---|
| **Chat Interface** | Antarmuka chat sederhana untuk interaksi tanya-jawab |
| **PokeAPI Integration** | Akses real-time ke data terstruktur Pokemon |
| **Bulbapedia Scraping** | Pre-scrape 50–100 halaman lore dan trivia |
| **Intent Classification** | Klasifikasi otomatis jenis pertanyaan (Level 1–4) |
| **Retrieval-Augmented Generation (RAG)** | Pencarian semantik di corpus Bulbapedia untuk pertanyaan lore |
| **Multi-step Reasoning** | Kemampuan menggabungkan data dari beberapa sumber dalam satu jawaban |
| **Response Formatting** | Jawaban terformat sesuai konteks (tabel, narasi, list) |
| **Caching** | Cache respons PokeAPI untuk mengurangi latency dan beban API |
| **Error Handling** | Fallback graceful ketika sumber data tidak tersedia |
| **Generation 1–9 Pokemon** | Semua Pokemon dari Gen 1 hingga Gen 9 (data terstruktur) |

### 7.2 ❌ Di Luar Scope (Out-of-Scope)

| Fitur | Alasan Pengecualian |
|---|---|
| **Real-time Battle Simulator** | Kompleksitas tinggi, memerlukan game engine terpisah |
| **Team Builder Tool** | Fitur terpisah yang memerlukan UI dan logika khusus |
| **Image Generation/Recognition** | Memerlukan model vision terpisah, di luar fokus Phase 1 |
| **Fan-made / ROM Hack Data** | Hanya mencakup data Pokemon resmi |
| **Trading Card Game (TCG) Data** | Fokus pada main series games, bukan TCG |
| **Pokemon GO / Pokemon Unite Data** | Fokus pada main series; spin-off memiliki mekanik berbeda |
| **User Accounts & History** | Phase 1 bersifat stateless, tidak menyimpan riwayat percakapan |
| **Multi-turn Deep Conversation** | Phase 1 fokus pada single-turn Q&A yang kuat |
| **Live Bulbapedia Scraping** | Hanya pre-scraped data; tidak ada real-time scraping |
| **Scraping lebih dari 100 halaman** | Dibatasi 50–100 halaman untuk menjaga scope tetap terkendali |

---

## 8. Trade-offs & Keputusan Desain

### 8.1 Trade-off Utama

| Keputusan | Apa yang Kita Pilih | Apa yang Kita Korbankan | Alasan |
|---|---|---|---|
| **Pre-scrape vs Live Scrape** | Pre-scrape Bulbapedia | Data bisa stale/outdated | Latensi jauh lebih rendah; data lore Pokemon jarang berubah |
| **50–100 halaman vs Full Bulbapedia** | 50–100 halaman terkurasi | Cakupan lore tidak lengkap | Scope terkendali; fokus pada Pokemon & topik paling populer |
| **Single-turn vs Multi-turn** | Single-turn Q&A | Tidak bisa follow-up questions | Arsitektur lebih sederhana; setiap pertanyaan berdiri sendiri |
| **RAG vs Fine-tuning** | RAG (Retrieval-Augmented Generation) | Model tidak "tahu" lore secara native | Lebih fleksibel, bisa update corpus tanpa re-training |
| **PokeAPI vs Scrape Semua** | PokeAPI untuk data terstruktur | Ketergantungan pada API eksternal | Data terstruktur PokeAPI jauh lebih reliable dan bersih |
| **Akurasi vs Kreativitas** | Akurasi untuk Level 1–2, kreativitas untuk Level 3–4 | Jawaban Level 3–4 mungkin subjektif | Pertanyaan vibe-based inherently subjektif; akurasi fakta tetap prioritas |

### 8.2 Risiko & Mitigasi

| Risiko | Dampak | Probabilitas | Mitigasi |
|---|---|---|---|
| PokeAPI down/rate-limited | Pertanyaan Level 1–2 gagal | Rendah | Caching agresif + fallback ke data lokal |
| Bulbapedia mengubah struktur HTML | Scraping gagal → data lore hilang | Sedang | Scraper modular + monitoring + data backup |
| Halusinasi pada pertanyaan lore | Jawaban salah/menyesatkan | Sedang | RAG dengan source citation + confidence scoring |
| Pertanyaan di luar cakupan corpus | Jawaban kosong/tidak relevan | Tinggi | Fallback jujur: *"Saya belum punya info tentang itu"* |
| Query ambigu ("Pokemon terkuat") | Jawaban tidak memuaskan | Sedang | Clarification prompt + multiple interpretation |

---

## 9. Asumsi & Dependensi

### 9.1 Asumsi

1. **PokeAPI tetap gratis dan tersedia** — Tidak ada rencana PokeAPI untuk membatasi akses secara signifikan.
2. **Bulbapedia tidak memblokir scraping** — Scraping dilakukan secara etis dengan rate limiting dan `robots.txt` compliance.
3. **Data Pokemon relatif statis** — Lore Pokemon yang sudah dirilis tidak berubah secara fundamental (hanya tambahan dari game baru).
4. **LLM tersedia** — Asisten memerlukan akses ke Large Language Model (misalnya GPT-4, Claude, atau Gemini) untuk generasi respons.

### 9.2 Dependensi Teknis

| Dependensi | Tipe | Catatan |
|---|---|---|
| PokeAPI | Eksternal API | Rate limit: 100 req/min (fair use) |
| Bulbapedia | Eksternal Website | Scrape etis, patuhi `robots.txt` |
| LLM Provider | Eksternal API | GPT-4 / Claude / Gemini (TBD) |
| Vector Database | Infrastruktur | Untuk menyimpan embeddings Bulbapedia (e.g., ChromaDB, Pinecone) |
| Embedding Model | Eksternal/Lokal | Untuk mengubah teks menjadi embedding (e.g., OpenAI Ada, Sentence Transformers) |

---

## 10. Milestone & Timeline (Estimasi)

| Phase | Milestone | Estimasi Durasi |
|---|---|---|
| **Phase 1A** | Data Pipeline: PokeAPI integration + caching | 1 minggu |
| **Phase 1B** | Data Pipeline: Bulbapedia scraping + chunking + embedding | 1–2 minggu |
| **Phase 1C** | Core Agent: Intent classification + routing | 1 minggu |
| **Phase 1D** | Core Agent: RAG pipeline + response generation | 1–2 minggu |
| **Phase 1E** | Interface: Chat UI sederhana | 1 minggu |
| **Phase 1F** | Testing & Polish | 1 minggu |
| **Total Phase 1** | **MVP Agentic Pokedex** | **~6–8 minggu** |

---

## 11. Open Questions

> [!IMPORTANT]
> Pertanyaan berikut perlu dijawab sebelum memulai implementasi:

1. **LLM Provider** — Model mana yang akan digunakan sebagai backbone? (GPT-4, Claude, Gemini, atau local model?)
2. **Vector Store** — Apakah menggunakan solusi cloud (Pinecone) atau lokal (ChromaDB, FAISS)?
3. **Deployment Target** — Di mana asisten ini akan di-deploy? (Web app, Discord bot, Telegram bot, CLI?)
4. **Bahasa Utama** — Apakah respons default dalam Bahasa Indonesia, English, atau bilingual?
5. **Halaman Bulbapedia Prioritas** — Apakah ada daftar spesifik Pokemon/topik yang harus di-scrape terlebih dahulu?
6. **Budget API** — Berapa budget bulanan untuk LLM API calls?

---

## 12. Referensi

- [PokeAPI Documentation](https://pokeapi.co/docs/v2)
- [Bulbapedia Main Page](https://bulbapedia.bulbagarden.net/wiki/Main_Page)
- [RAG (Retrieval-Augmented Generation) Paper](https://arxiv.org/abs/2005.11401)

---

*Dokumen ini adalah living document dan akan diperbarui seiring perkembangan proyek.*
