-- Resize embedding dimension to match Gemini `gemini-embedding-001` (3072 dims)
--
-- This migration updates:
-- - table column type: pokemon_lore.embedding -> vector(3072)
-- - RPC function signatures to accept vector(3072)
--
-- IMPORTANT:
-- If you already inserted data with a different dimension, you must re-embed/re-ingest.

-- 0) Drop HNSW index (HNSW supports <= 2000 dimensions)
drop index if exists public.pokemon_lore_embedding_hnsw;

-- 1) Update table column type
alter table public.pokemon_lore
  alter column embedding type vector(3072);

-- 2) Drop existing RPCs (signatures) then recreate with vector(3072)
drop function if exists public.match_pokemon_lore(vector(768), double precision, integer, text);
drop function if exists public.match_documents(vector(768), double precision, integer, text);
drop function if exists public.match_pokemon_lore(vector(3072), double precision, integer, text);
drop function if exists public.match_documents(vector(3072), double precision, integer, text);

create function public.match_documents (
  query_embedding vector(3072),
  match_threshold float default 0.7,
  match_count int default 5,
  filter_pokemon_name text default null
)
returns table (
  id uuid,
  pokemon_name text,
  source_url text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    pokemon_lore.id,
    pokemon_lore.pokemon_name,
    pokemon_lore.source_url,
    pokemon_lore.content,
    1 - (pokemon_lore.embedding <=> query_embedding) as similarity
  from public.pokemon_lore
  where 1 - (pokemon_lore.embedding <=> query_embedding) > match_threshold
    and (filter_pokemon_name is null or pokemon_lore.pokemon_name = filter_pokemon_name)
  order by pokemon_lore.embedding <=> query_embedding
  limit match_count;
$$;

create function public.match_pokemon_lore (
  query_embedding vector(3072),
  match_threshold float default 0.7,
  match_count int default 5,
  filter_pokemon_name text default null
)
returns table (
  id uuid,
  pokemon_name text,
  source_url text,
  content text,
  similarity float
)
language sql stable
as $$
  select * from public.match_documents(
    query_embedding => $1,
    match_threshold => $2,
    match_count => $3,
    filter_pokemon_name => $4
  );
$$;

-- 3) Index note
-- pgvector index types (HNSW / IVFFLAT) cannot index vectors with > 2000 dimensions.
-- With 3072-dim embeddings, keep this table un-indexed for vector similarity search.
-- For MVP scope (50–100 pages => a few hundred to a few thousand rows), sequential scan is acceptable.
--
-- Add a regular index for the optional pokemon_name filter to speed up filtered searches.
create index if not exists pokemon_lore_pokemon_name_idx
  on public.pokemon_lore (pokemon_name);

