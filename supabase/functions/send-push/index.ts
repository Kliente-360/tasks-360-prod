// Edge Function: send-push (dez/2026)
//
// Notificação do sistema (Web Push) para tudo que entra no sino.
//
//   GET  → { publicKey } · chave pública VAPID para o navegador se inscrever
//   POST { id } → chamado pelo trigger trg_notification_push (pg_net) logo
//          após o insert em notifications. Relê a linha com a service role e
//          marca push_enviado_em: só envia se a notificação tem <10 min e
//          ainda não foi enviada. Por isso não precisa de segredo de entrada
//          (deploy com --no-verify-jwt) e não dá para reenviar nem forjar.
//
// Envia para todos os aparelhos inscritos do destinatário. Inscrição que o
// serviço de push recusa como inexistente (404/410) é apagada.
//
// Secrets (supabase secrets set ... · ver scripts/setup-web-push.sh):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY · par gerado por `npx web-push generate-vapid-keys`
//   VAPID_SUBJECT · mailto: ou https: de contato (exigido pelos serviços de push)
//   PUSH_PAUSADO  · opcional; se definido, não envia nada

import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') ?? '';
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') ?? '';
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? '';
const PAUSADO = !!Deno.env.get('PUSH_PAUSADO');

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const configurado = !!(VAPID_PUBLIC && VAPID_PRIVATE && VAPID_SUBJECT);
if (configurado) webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

const MAX_PREVIEW = 300;
const corta = (s: unknown, n: number) => (typeof s === 'string' && s.length > n ? s.slice(0, n - 1) + '…' : s);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  if (req.method === 'GET') {
    return configurado ? json({ publicKey: VAPID_PUBLIC }) : json({ error: 'push não configurado' }, 503);
  }
  if (req.method !== 'POST') return json({ error: 'método não suportado' }, 405);
  if (!configurado || PAUSADO) return json({ ok: true, ignorado: PAUSADO ? 'pausado' : 'sem chaves' });

  let id = '';
  try {
    id = String(((await req.json()) as { id?: string }).id ?? '');
  } catch { /* corpo inválido */ }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'id inválido' }, 400);

  const sb = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

  // Trava de envio único: só a primeira chamada para uma notificação recente passa
  const limite = new Date(Date.now() - 10 * 60_000).toISOString();
  const { data: n, error } = await sb
    .from('notifications')
    .update({ push_enviado_em: new Date().toISOString() })
    .eq('id', id)
    .is('push_enviado_em', null)
    .gt('criado_em', limite)
    .select('id, recipient_pessoa_id, kind, payload, source_task_id')
    .maybeSingle();
  if (error) return json({ error: error.message }, 500);
  if (!n) return json({ ok: true, ignorado: 'já enviada, antiga ou inexistente' });

  const { data: subs, error: errSubs } = await sb
    .from('push_subscriptions')
    .select('id, endpoint, p256dh, auth')
    .eq('pessoa_id', n.recipient_pessoa_id);
  if (errSubs) return json({ error: errSubs.message }, 500);
  if (!subs?.length) return json({ ok: true, enviados: 0 });

  // Total de não lidas do destinatário: número no ícone do app
  const { count: naoLidas } = await sb
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('recipient_pessoa_id', n.recipient_pessoa_id)
    .is('read_at', null);

  // O service worker monta o texto (mesmo módulo do sino); payload enxuto (<4 KB)
  const payload = (n.payload ?? {}) as Record<string, unknown>;
  const corpo = JSON.stringify({
    id: n.id,
    nao_lidas: naoLidas ?? undefined,
    kind: n.kind,
    source_task_id: n.source_task_id,
    payload: {
      author: corta(payload.author, 80),
      cliente: corta(payload.cliente, 80),
      titulo: corta(payload.titulo, 150),
      preview: corta(payload.preview, MAX_PREVIEW),
      from: corta(payload.from, 40),
      to: corta(payload.to, 40),
    },
  });

  let enviados = 0;
  const mortas: string[] = [];
  const falhas: string[] = [];
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          corpo,
          { TTL: 24 * 3600, urgency: 'high' },
        );
        enviados++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) mortas.push(s.id);
        else falhas.push(`${status ?? '?'} ${(e as Error).message}`.slice(0, 200));
      }
    }),
  );

  if (mortas.length) await sb.from('push_subscriptions').delete().in('id', mortas);
  if (enviados) {
    const vivas = subs.map((s) => s.id).filter((x) => !mortas.includes(x));
    await sb.from('push_subscriptions').update({ ultimo_envio_em: new Date().toISOString() }).in('id', vivas);
  }
  if (falhas.length) console.warn('[send-push] falhas', falhas);
  return json({ ok: true, enviados, removidas: mortas.length, falhas: falhas.length });
});
