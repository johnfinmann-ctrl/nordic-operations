-- Nordic AI proxy: forbrugstæller. KØRES IKKE automatisk — kun når et rigtigt
-- Supabase-projekt er tilsluttet og du har godkendt det.
-- Gemmer kun et døgnantal pr. hashet IP. Ingen spørgsmål, svar eller rå IP'er.

create table if not exists public.nordic_ai_usage (
  day date not null default current_date,
  ip_hash text not null,                 -- salted SHA-256, aldrig rå IP
  hits integer not null default 0,
  primary key (day, ip_hash)
);

alter table public.nordic_ai_usage enable row level security;
-- Ingen policies: ingen offentlig adgang. Kun service role (serverfunktionen) kan skrive.

create or replace function public.nordic_ai_hit(p_ip_hash text, p_ip_cap int, p_global_cap int)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_global int;
  v_ip int;
begin
  select coalesce(sum(hits), 0) into v_global from public.nordic_ai_usage where day = current_date;
  if v_global >= p_global_cap then return 'global_cap'; end if;

  insert into public.nordic_ai_usage(day, ip_hash, hits) values (current_date, p_ip_hash, 1)
  on conflict (day, ip_hash) do update set hits = public.nordic_ai_usage.hits + 1
  returning hits into v_ip;

  if v_ip > p_ip_cap then return 'ip_cap'; end if;
  return 'ok';
end;
$$;

revoke all on function public.nordic_ai_hit(text, int, int) from public, anon, authenticated;
grant execute on function public.nordic_ai_hit(text, int, int) to service_role;

-- Oprydning (kør fx dagligt): delete from public.nordic_ai_usage where day < current_date - 7;
