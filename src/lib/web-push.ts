/**
 * Web Push (dez/2026) · notificação do sistema no navegador e no PWA.
 *
 * - A chave pública VAPID vem da edge function send-push (GET), que lê dos
 *   secrets do Supabase: não fica no código nem no Vercel.
 * - A inscrição do aparelho é gravada pela RPC app_push_registrar (vincula
 *   à pessoa logada; troca de dono se outra pessoa logar no mesmo navegador).
 * - iPhone: só funciona no app adicionado à tela de início (iOS 16.4+).
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export type EstadoPush = 'carregando' | 'indisponivel' | 'iphone-sem-app' | 'negado' | 'ativo' | 'inativo';

export function pushSuportado(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/** iPhone/iPad fora do app instalado: o Safari comum não tem push. */
export function iphoneSemApp(): boolean {
  if (typeof window === 'undefined') return false;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const instalado = window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return ios && !instalado;
}

/** Service worker pronto (só existe no build de produção). */
async function registro(): Promise<ServiceWorkerRegistration | null> {
  const reg = await Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((r) => setTimeout(() => r(null), 5000)),
  ]);
  return reg;
}

export async function estadoPush(): Promise<EstadoPush> {
  if (!pushSuportado()) return iphoneSemApp() ? 'iphone-sem-app' : 'indisponivel';
  if (Notification.permission === 'denied') return 'negado';
  const reg = await registro();
  if (!reg) return 'indisponivel';
  const sub = await reg.pushManager.getSubscription();
  if (sub && Notification.permission === 'granted') return 'ativo';
  // Servidor ainda sem as chaves (setup pendente): não oferece o botão
  try {
    await chavePublica();
  } catch {
    return 'indisponivel';
  }
  return 'inativo';
}

let chaveCache: string | null = null;
async function chavePublica(): Promise<string> {
  if (chaveCache) return chaveCache;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const r = await fetch(`${base}/functions/v1/send-push`, { method: 'GET' });
  if (!r.ok) throw new Error('Notificações ainda não configuradas no servidor.');
  const j = (await r.json()) as { publicKey?: string };
  if (!j.publicKey) throw new Error('Notificações ainda não configuradas no servidor.');
  chaveCache = j.publicKey;
  return j.publicKey;
}

function base64UrlParaBytes(b64: string): Uint8Array<ArrayBuffer> {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function registrar(sb: SupabaseClient, sub: PushSubscription): Promise<void> {
  const j = sub.toJSON();
  const { error } = await sb.rpc('app_push_registrar', {
    p_endpoint: sub.endpoint,
    p_p256dh: j.keys?.p256dh ?? '',
    p_auth: j.keys?.auth ?? '',
    p_user_agent: navigator.userAgent.slice(0, 300),
  });
  if (error) throw new Error(error.message);
}

/** Pede permissão (precisa vir de um clique) e inscreve este aparelho. */
export async function ativarPush(sb: SupabaseClient): Promise<void> {
  if (!pushSuportado()) throw new Error('Este navegador não aceita notificações.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Permissão de notificação não concedida.');
  const reg = await registro();
  if (!reg) throw new Error('O app ainda está carregando. Tente de novo em alguns segundos.');
  const chave = await chavePublica();
  let sub = await reg.pushManager.getSubscription();
  // Chave trocada no servidor: refaz a inscrição
  const atual = sub?.options.applicationServerKey;
  if (sub && atual) {
    const a = new Uint8Array(atual);
    const b = base64UrlParaBytes(chave);
    if (a.length !== b.length || a.some((v, i) => v !== b[i])) {
      await sub.unsubscribe();
      sub = null;
    }
  }
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64UrlParaBytes(chave) });
  }
  await registrar(sb, sub);
}

export async function desativarPush(sb: SupabaseClient): Promise<void> {
  if (!pushSuportado()) return;
  const reg = await registro();
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  await sb.rpc('app_push_remover', { p_endpoint: sub.endpoint });
  await sub.unsubscribe();
}

/** Ao abrir o app: se já está ativo, regrava a inscrição (troca de login, endpoint renovado). */
export async function sincronizarPush(sb: SupabaseClient): Promise<void> {
  if (!pushSuportado() || Notification.permission !== 'granted') return;
  const reg = await registro();
  const sub = await reg?.pushManager.getSubscription();
  if (sub) await registrar(sb, sub);
}
