-- Supabase migration: pgvector + pokemon_lore vector store
-- Target usage:
-- - Insert: (pokemon_name, source_url, content, embedding)
-- - Query via RPC: match_documents(query_embedding, match_threshold, match_count, filter_pokemon_name?)

-- Enable required extensions
create extension if not exists vector with schema extensions;
create extension if not exists pgcrypto;

-- Vector store table for Bulbapedia chunks
create table if not exists public.pokemon_lore (
  id uuid primary key default gen_random_uuid(),
  pokemon_name text not null,
  source_url text,
  content text not null,
  embedding vector(768) not null
);

-- Similarity search RPC (cosine similarity)
-- Returns: best-matching chunks above match_threshold
create or replace function public.match_documents (
  query_embedding vector(768),
  match_threshold float default 0.7,
  match_count int default 5,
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
  from public.pokemon_lore
  where 1 - (pokemon_lore.embedding <=> query_embedding) > match_threshold
    and (filter_pokemon_name is null or pokemon_lore.pokemon_name = filter_pokemon_name)
  order by pokemon_lore.embedding <=> query_embedding
  limit match_count;
$$;

-- Backward-compatible alias (used by older docs)
create or replace function public.match_pokemon_lore (
  query_embedding vector(768),
  match_threshold float default 0.7,
  match_count int default 5,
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
  select * from public.match_documents(
    query_embedding => $1,
    match_threshold => $2,
    match_count => $3,
    filter_pokemon_name => $4
  );
$$;

-- Recommended index for vector similarity
create index if not exists pokemon_lore_embedding_hnsw
  on public.pokemon_lore
  using hnsw (embedding vector_cosine_ops);

