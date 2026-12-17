-- TokenTrim Supabase Schema
-- Run this in Supabase SQL Editor. All tables have RLS enabled with NO public
-- policies so only server routes using SUPABASE_SERVICE_ROLE_KEY can access them.

create table if not exists reports (
  id text primary key,
  lines jsonb not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  report_id text references reports(id) on delete set null,
  email text not null,
  company text,
  role text,
  spend_band text,
  created_at timestamptz not null default now()
);

create table if not exists llm_usage (
  day date primary key,
  calls int not null default 0,
  spend_usd numeric not null default 0
);

create table if not exists ip_rate_limits (
  ip_hash text not null,
  bucket_hour timestamptz not null,
  calls int not null default 0,
  primary key (ip_hash, bucket_hour)
);

alter table reports enable row level security;
alter table leads enable row level security;
alter table llm_usage enable row level security;
alter table ip_rate_limits enable row level security;

create or replace function increment_llm_usage(p_day date, p_cost numeric)
returns table(calls int, spend_usd numeric)
language plpgsql
security definer
as $$
begin
  insert into llm_usage (day, calls, spend_usd)
  values (p_day, 1, greatest(0, p_cost))
  on conflict (day)
  do update set
    calls = llm_usage.calls + 1,
    spend_usd = llm_usage.spend_usd + greatest(0, p_cost);

  return query
    select u.calls, u.spend_usd
    from llm_usage u
    where u.day = p_day;
end;
$$;

create or replace function increment_ip_rate_limit(p_ip_hash text, p_bucket_hour timestamptz)
returns int
language plpgsql
security definer
as $$
declare
  new_calls int;
begin
  insert into ip_rate_limits (ip_hash, bucket_hour, calls)
  values (p_ip_hash, p_bucket_hour, 1)
  on conflict (ip_hash, bucket_hour)
  do update set calls = ip_rate_limits.calls + 1
  returning calls into new_calls;

  return new_calls;
end;
$$;

grant usage on schema public to service_role;
grant select, insert on table public.reports to service_role;
grant select, insert on table public.leads to service_role;
grant select, insert, update on table public.llm_usage to service_role;
grant select, insert, update on table public.ip_rate_limits to service_role;
grant execute on function public.increment_llm_usage(date, numeric) to service_role;
grant execute on function public.increment_ip_rate_limit(text, timestamptz) to service_role;

revoke execute on function public.increment_llm_usage(date, numeric) from public, anon, authenticated;
revoke execute on function public.increment_ip_rate_limit(text, timestamptz) from public, anon, authenticated;
