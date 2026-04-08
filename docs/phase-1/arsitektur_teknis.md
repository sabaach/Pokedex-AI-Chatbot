# Dokumentasi Teknis Arsitektur: Agentic Pokedex

Dokumen ini menjelaskan arsitektur teknis dari sistem Agentic Pokedex, termasuk stack teknologi yang digunakan, alur pengambilan keputusan (routing) oleh Agent AI, dan panduan migrasi database vektor menggunakan Supabase.

## 1. Stack Teknologi

Sistem Agentic Pokedex dibangun menggunakan stack teknologi berikut:

- **Frontend & Backend**: **Next.js (App Router)**. Digunakan untuk merender struktur UI/UX dari Pokedex (Frontend) sekaligus menangani API Routes (Backend) untuk interaksi dengan Agent, PokeAPI, dan Supabase secara aman (server-side).
- **Database & Vector Store**: **Supabase (PostgreSQL)**. Digunakan sebagai database utama. Penyimpanan data *lore* dan teks *Bulbapedia* yang sudah melalui proses embedding akan memanfaatkan ekstensi **pgvector** di dalam basis data Supabase.
- **LLM & Embeddings**: **Google Gemini**. Digunakan sebagai "otak" dari Agent (LLM) untuk memahami kueri pengguna, mengambil keputusan routing, merangkum jawaban, serta sebagai model Embedding untuk mengubah teks (chunk) dari Bulbapedia menjadi representasi vektor.

## 2. Arsitektur Pengambilan Keputusan Agent (Routing)

Core dari Agentic Pokedex adalah kemampuan Agent (Gemini) untuk menentukan **sumber data** mana yang paling relevan untuk menjawab pertanyaan pengguna. Sebelum mengambil data, Agent melakukan *Intent Classification* (Klasifikasi Niat) dari prompt pengguna. Agent dirancang untuk berfungsi sebagai ReAct (Reasoning and Acting) atau function-caller yang cerdas.

### A. Kapan menggunakan PokeAPI (Data Terstruktur)
Agen akan memanggil alat (*tools*) pengambil data dari PokeAPI ketika pengguna menanyakan data numerik, kategorikal, atau atribut pasti (*hard-facts*) dari sebuah Pokémon atau aspek dalam game.
- **Kondisi / Contoh Query**: "Berapa base stat Attack dari Charizard?", "Apa tipe dari Gengar?", "Jelaskan ability Intimidate", "Apa saja kelemahan tipe Dragon?".
- **Alasan**: PokeAPI menyediakan data terstruktur (JSON) yang sangat akurat, terbarui, dan memiliki standar baku. Jauh lebih efisien dan akurat mengambil data *hard-facts* ini dari API REST ketimbang mencarinya pada dataset berbasis teks.

### B. Kapan menggunakan Vector Database (Lore/Trivia via RAG)
Agen akan melakukan pencarian kesamaan semantik (*Similarity Search/RAG*) ke Supabase (pgvector) ketika pengguna menanyakan informasi yang sifatnya naratif, latar belakang cerita (*lore*), trivia anime/manga, perilaku Pokémon di alam liar, atau asal-usul desain.
- **Kondisi / Contoh Query**: "Kenapa Cubone memakai tengkorak ibunya?", "Ceritakan sejarah perang kuno di region Kalos", "Bagaimana hubungan persaingan antara Zangoose dan Seviper?".
- **Alasan**: Informasi ini berbentuk narasi artikel panjang yang tidak tersedia di PokeAPI. Data ini diambil dari *Knowledge Base* (hasil *scrape* Bulbapedia) yang sudah dipecah (*chunked*) dan diubah menjadi vektor (*embedded*) menggunakan embedding Gemini.

### C. Kapan menggabungkan Keduanya (Hybrid)
Agen akan melakukan kedua pendekatan secara bersamaan atau sekuensial ketika kueri pengguna mencakup perpaduan dari metrik/fakta terstruktur dan latar belakang cerita sekaligus.
- **Kondisi / Contoh Query**: "Tolong sebutkan base stats dari Arceus dan ceritakan lore bagaimana dia menciptakan universe Pokémon."
- **Alur Kerja Hybrid**:
  1. Agent mengidentifikasi dua *intent* spesifik dari satu prompt.
  2. Agent memanggil fungsi `getPokemonStats("arceus")` dari `PokeAPI`.
  3. Agent memanggil fungsi pencarian vektor `searchLore("arceus creation universe")` ke `Supabase (pgvector)`.
  4. Agent (Gemini LLM) melakukan sintesis atau penyatuan dari dua format respons tersebut menjadi satu narasi balasan yang rapi dan memukau bagi pengguna.

---

## 3. Panduan Migrasi pgvector di Supabase

Untuk memungkinkan Supabase berfungsi sebagai Vector Store bagi chunk artikel Bulbapedia, kita perlu mengaktifkan ekstensi `vector` dan mengatur skema tabel penyimpanan dokumen serta vektornya.

Berikut adalah langkah-langkah SQL migrasi yang perlu dieksekusi (bisa melalui **SQL Editor** pada Supabase Dashboard):

### Step 1: Mengaktifkan Ekstensi pgvector
Aktifkan ekstensi pada schema extensions jika belum dijalankan.
```sql
create extension if not exists vector
with schema extensions;
```

### Step 2: Membuat Tabel Data Vektor
Buat tabel untuk menyimpan referensi dokumen, teks asli (*chunk*), dan *embedding*-nya.
```sql
create table if not exists pokemon_lore (
  id uuid primary key default gen_random_uuid(),
  pokemon_name text not null, -- Sebagai meta-filter (opsional, membantu akurasi pencarian)
  source_url text,            -- URL sumber info dari Bulbapedia
  content text not null,      -- Potongan teks / chunk
  embedding vector(768)       -- PERHATIAN: Sesuaikan '768' dengan jumlah dimensi dari Model Embedding Gemini yang digunakan
);
```

### Step 3: Membuat Fungsi Pencarian Kosinus (Match Function)
Untuk mengambil data dari dalam Next.js menggunakan database client, kita sebaiknya membuat function RPC (*Remote Procedure Call*). Fungsi ini menggunakan operasi *Cosine Distance* (`<=>`) untuk menemukan vektor paling identik dengan *query* dari pengguna.
```sql
create or replace function match_pokemon_lore (
  query_embedding vector(768),
  match_threshold float,       -- Batas minimal kesamaan, contoh: 0.7 
  match_count int,             -- Limit pengambilan chunk, misal: top 5 chunk
  filter_pokemon_name text default null
)
returns table (
  id uuid,
  pokemon_name text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    pokemon_lore.id,
    pokemon_lore.pokemon_name,
    pokemon_lore.content,
    1 - (pokemon_lore.embedding <=> query_embedding) as similarity
  from pokemon_lore
  where 1 - (pokemon_lore.embedding <=> query_embedding) > match_threshold
    and (filter_pokemon_name is null or pokemon_lore.pokemon_name = filter_pokemon_name)
  order by pokemon_lore.embedding <=> query_embedding
  limit match_count;
$$;
```

### Step 4: Menambahkan Indeks hnsw (Direkomendasikan)
Untuk memastikan performa *Similarity Search* tidak menjadi *bottleneck* ketika data dokumen (chunk Bulbapedia) mencapai ratusan ribu *row*, sangat disarankan untuk mengatur indeks skala besar.
```sql
create index on pokemon_lore using hnsw (embedding vector_cosine_ops);
```

## Ringkasan
Kombinasi Next.js, Supabase + pgvector, dan intelligence Gemini memberikan fondasi kokoh untuk Agentic Pokedex. Pengambilan keputusan arsitektur di level Agent (API vs RAG vs Keduanya) akan memastikan *Assistant* dapat diandalkan secara data tanpa kehilangan kedalaman cerita dari *lore* aslinya.
