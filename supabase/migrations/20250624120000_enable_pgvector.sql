-- Epic 0: enable pgvector for vector similarity search.
-- kb_chunks and capabilities tables are added in Epic 1.

create extension if not exists vector with schema extensions;

comment on extension vector is 'pgvector — required for kb_chunks.embedding (Epic 1)';
