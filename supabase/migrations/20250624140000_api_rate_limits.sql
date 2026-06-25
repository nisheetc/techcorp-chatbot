-- Sliding-window rate limit counters for public API routes.
-- Keys are scoped identifiers such as "chat:203.0.113.42".

create table if not exists public.api_rate_limits (
  bucket text primary key,
  count integer not null default 1,
  expires_at timestamptz not null
);

create index if not exists api_rate_limits_expires_at_idx
  on public.api_rate_limits (expires_at);

-- Atomically increment a bucket and report whether the caller is within limit.
create or replace function public.check_and_increment_rate_limit(
  p_bucket text,
  p_max integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
as $$
declare
  v_count integer;
  v_expires timestamptz;
  v_window interval;
begin
  v_window := make_interval(secs => p_window_seconds);
  v_expires := now() + v_window;

  insert into public.api_rate_limits as limits (bucket, count, expires_at)
  values (p_bucket, 1, v_expires)
  on conflict (bucket) do update
  set
    count = case
      when limits.expires_at < now() then 1
      else limits.count + 1
    end,
    expires_at = case
      when limits.expires_at < now() then excluded.expires_at
      else limits.expires_at
    end
  returning limits.count, limits.expires_at into v_count, v_expires;

  allowed := v_count <= p_max;
  remaining := greatest(0, p_max - v_count);
  reset_at := v_expires;
  return next;
end;
$$;

-- Best-effort cleanup for expired buckets (safe to run periodically).
create or replace function public.cleanup_expired_rate_limits()
returns integer
language plpgsql
as $$
declare
  v_deleted integer;
begin
  delete from public.api_rate_limits
  where expires_at < now() - interval '1 day';

  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;
