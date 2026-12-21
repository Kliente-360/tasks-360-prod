-- ============================================================
-- Web Push · notificação do sistema (navegador e PWA) · dez/2026 · v1.03.350
-- ============================================================
--
-- O quê: tudo que entra em `notifications` (o sino) também vira notificação
-- do sistema nos aparelhos em que a pessoa ativou (botão "Ativar" no sino).
--
--   1. push_subscriptions · um registro por aparelho/navegador inscrito.
--      RLS: cada pessoa só lê as suas. Escrita só pelas RPCs abaixo.
--   2. app_push_registrar / app_push_remover · RPCs security definer
--      (upsert por endpoint: se outra pessoa logar no mesmo navegador, o
--      aparelho passa a ser dela).
--   3. notifications.push_enviado_em · trava de envio único. A edge function
--      send-push só manda se a linha é recente (<10 min) e ainda não foi
--      enviada; assim o endpoint não precisa de segredo e não dá para
--      reenviar nem forjar avisos.
--   4. Trigger after insert em notifications → pg_net chama send-push só
--      com o id (e só se o destinatário tem aparelho inscrito).
--
-- Dependências: extensão pg_net (já usada pelo dispatch_webhook) · edge
-- function send-push publicada com --no-verify-jwt e secrets VAPID_* (ver
-- scripts/setup-web-push.sh).
-- Idempotente. Rollback:
--   drop trigger if exists trg_notification_push on public.notifications;
--   drop function if exists public.trg_notification_push();
--   drop function if exists public.app_push_registrar(text, text, text, text);
--   drop function if exists public.app_push_remover(text);
--   drop table if exists public.push_subscriptions;
--   alter table public.notifications drop column if exists push_enviado_em;

-- 1 · Aparelhos inscritos
create table if not exists public.push_subscriptions (
  id            uuid primary key default gen_random_uuid(),
  pessoa_id     uuid not null references public.pessoas(id) on delete cascade,
  endpoint      text not null unique,
  p256dh        text not null,
  auth          text not null,
  user_agent    text,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  ultimo_envio_em timestamptz
);
create index if not exists push_subscriptions_pessoa_idx on public.push_subscriptions (pessoa_id);

alter table public.push_subscriptions enable row level security;
drop policy if exists push_subscriptions_select_self on public.push_subscriptions;
create policy push_subscriptions_select_self on public.push_subscriptions
  for select using (pessoa_id = app_pessoa_id());

-- 2 · RPCs de inscrição
create or replace function public.app_push_registrar(
  p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null
) returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_pessoa uuid := app_pessoa_id();
begin
  if v_pessoa is null then
    raise exception 'pessoa não vinculada ao login';
  end if;
  if coalesce(p_endpoint, '') !~ '^https://' or coalesce(p_p256dh, '') = '' or coalesce(p_auth, '') = '' then
    raise exception 'inscrição inválida';
  end if;
  insert into push_subscriptions (pessoa_id, endpoint, p256dh, auth, user_agent)
  values (v_pessoa, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set pessoa_id = excluded.pessoa_id,
        p256dh = excluded.p256dh,
        auth = excluded.auth,
        user_agent = excluded.user_agent,
        atualizado_em = now();
end;
$$;

create or replace function public.app_push_remover(p_endpoint text) returns void
language sql
security definer
set search_path to 'public'
as $$
  delete from push_subscriptions where endpoint = p_endpoint and pessoa_id = app_pessoa_id();
$$;

revoke all on function public.app_push_registrar(text, text, text, text) from public, anon;
revoke all on function public.app_push_remover(text) from public, anon;
grant execute on function public.app_push_registrar(text, text, text, text) to authenticated;
grant execute on function public.app_push_remover(text) to authenticated;

-- 3 · Trava de envio único
alter table public.notifications add column if not exists push_enviado_em timestamptz;

-- 4 · Trigger → send-push
create or replace function public.trg_notification_push() returns trigger
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
begin
  if exists (select 1 from push_subscriptions where pessoa_id = new.recipient_pessoa_id) then
    perform net.http_post(
      url     := 'https://nxtlipldmsopscpshrfd.supabase.co/functions/v1/send-push',
      body    := jsonb_build_object('id', new.id),
      headers := jsonb_build_object('Content-Type', 'application/json')
    );
  end if;
  return new;
exception when others then
  -- Push nunca pode impedir a notificação do sino
  raise warning 'trg_notification_push: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_notification_push on public.notifications;
create trigger trg_notification_push
  after insert on public.notifications
  for each row execute function public.trg_notification_push();
