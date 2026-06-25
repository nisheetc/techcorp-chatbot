-- Epic 1.1: kb_chunks + capabilities tables for RAG and structured matrix lookup.
-- Embedding: OpenAI text-embedding-3-small @ 1536 dimensions.

create table public.kb_chunks (
  id                  text primary key,
  product             text not null,
  section             text not null,
  content             text not null,
  is_table            boolean not null default false,
  embedding           extensions.vector(1536),
  knowledge_base_id   text not null default 'techcorp-default'
);

create index kb_chunks_embedding_idx
  on public.kb_chunks
  using ivfflat (embedding extensions.vector_cosine_ops)
  with (lists = 10);

create index kb_chunks_product_idx on public.kb_chunks (product);
create index kb_chunks_kb_id_idx on public.kb_chunks (knowledge_base_id);

create table public.capabilities (
  product             text not null,
  attribute           text not null,
  value               jsonb not null,
  knowledge_base_id   text not null default 'techcorp-default',
  primary key (product, attribute, knowledge_base_id)
);

create index capabilities_attribute_idx on public.capabilities (attribute);
create index capabilities_kb_id_idx on public.capabilities (knowledge_base_id);

create or replace function public.match_kb_chunks(
  query_embedding extensions.vector(1536),
  match_count int default 5,
  filter_product text default null,
  kb_id text default 'techcorp-default'
)
returns table (
  id text,
  product text,
  section text,
  content text,
  is_table boolean,
  similarity float
)
language plpgsql
stable
as $$
begin
  return query
  select
    k.id,
    k.product,
    k.section,
    k.content,
    k.is_table,
    (1 - (k.embedding <=> query_embedding))::float as similarity
  from public.kb_chunks k
  where k.knowledge_base_id = kb_id
    and k.embedding is not null
    and (filter_product is null or k.product = filter_product)
  order by k.embedding <=> query_embedding
  limit match_count;
end;
$$;

comment on table public.kb_chunks is 'Structure-aware prose/table chunks from knowledge-base/products/*.md';
comment on table public.capabilities is 'Structured capability matrix from capabilities.json for aggregation queries';
comment on column public.kb_chunks.embedding is 'OpenAI text-embedding-3-small (1536 dims)';
