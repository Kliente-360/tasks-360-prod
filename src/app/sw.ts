/// <reference lib="webworker" />

/**
 * Service Worker — Onda 0 · 4.I
 *
 * Gerado pelo @serwist/next em build (public/sw.js). Estratégia minimal
 * pra atender Lighthouse PWA + dar offline básico de shell:
 *
 * - precacheAndRoute() injeta automaticamente os assets do build
 *   (HTML/CSS/JS/fontes) com hash — cache-first com revalidação no
 *   próximo deploy via `__SW_MANIFEST` que o Serwist popula.
 * - defaultCache (runtime) cuida do que NÃO foi pré-cached: páginas
 *   navegáveis (network-first), JSON da Supabase (network-first com
 *   fallback de cache curto), imagens (stale-while-revalidate).
 * - skipWaiting + clientsClaim fazem o SW novo assumir imediatamente
 *   (combina com o update prompt do client que recarrega a aba).
 */

import { defaultCache } from '@serwist/next/worker';
import type { PrecacheEntry, SerwistGlobalConfig } from 'serwist';
import { Serwist } from 'serwist';
import { notifPush, type Notif } from '@/lib/notif-texto';

// Tipos extras pro escopo do SW
declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined;
  }
}

declare const self: ServiceWorkerGlobalScope;

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: defaultCache,
});

serwist.addEventListeners();

// ============================================================
// Web Push (dez/2026) · notificação do sistema para tudo que vai ao sino
// ============================================================
// A edge function send-push manda a linha de `notifications` (id, kind,
// payload, source_task_id). O texto sai do mesmo módulo do sino. Mostra
// sempre, mesmo com o app aberto em primeiro plano.
type PushDados = Pick<Notif, 'id' | 'kind' | 'payload' | 'source_task_id'> & { nao_lidas?: number };

self.addEventListener('push', (event) => {
  let n: PushDados | null = null;
  try {
    n = event.data?.json() as PushDados;
  } catch {
    n = null;
  }
  const { titulo, corpo } = n ? notifPush(n) : { titulo: 'tasks 360', corpo: 'Nova notificação' };
  // Número no ícone = não lidas do sino (send-push manda o total)
  const badge = typeof n?.nao_lidas === 'number' && 'setAppBadge' in self.navigator
    ? self.navigator.setAppBadge(n.nao_lidas).catch(() => undefined)
    : Promise.resolve();
  event.waitUntil(Promise.all([badge, self.registration.showNotification(titulo, {
      body: corpo,
      icon: '/assets/icon-192.png',
      badge: '/assets/icon-192.png',
      tag: n?.id ?? 'tasks360',
      lang: 'pt-BR',
      data: { notifId: n?.id ?? null, taskId: n?.source_task_id ?? null, kind: n?.kind ?? null },
    })]),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const d = (event.notification.data ?? {}) as { notifId?: string | null; taskId?: string | null; kind?: string | null };
  event.waitUntil(
    (async () => {
      const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const aberta = janelas.find((c) => new URL(c.url).origin === self.location.origin) as WindowClient | undefined;
      if (aberta) {
        // App aberto: foca e pede para abrir a tarefa (o sino marca como lida)
        await aberta.focus();
        aberta.postMessage({ tipo: 'notif-click', notifId: d.notifId, taskId: d.taskId, kind: d.kind });
        return;
      }
      // App fechado: abre na raiz (o middleware leva para /foco ou /portal, mantendo a query)
      const q = new URLSearchParams();
      if (d.notifId) q.set('notif', d.notifId);
      if (d.taskId) q.set('tarefa', d.taskId);
      await self.clients.openWindow(`/?${q.toString()}`);
    })(),
  );
});
