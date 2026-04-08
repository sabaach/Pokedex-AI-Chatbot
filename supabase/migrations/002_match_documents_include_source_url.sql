-- Update match_documents RPC to also return source_url
--
-- NOTE:
-- Postgres cannot "CREATE OR REPLACE" a function if the OUT/return row type changes.
-- So we must drop the old function signature first.

drop function if exists public.match_pokemon_lore(vector(768), double precision, integer, text);
drop function if exists public.match_documents(vector(768), double precision, integer, text);

create function public.match_documents (
  query_embedding vector(768),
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

-- Backward-compatible alias (used by older docs)
create function public.match_pokemon_lore (
  query_embedding vector(768),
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

