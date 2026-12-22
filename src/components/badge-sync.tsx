/**
 * Número no ícone do app (PWA · Web App Badging API: Android Chrome 81+,
 * iOS 16.4+ com o app na tela de início e notificações permitidas).
 *
 * dez/2026: o número é o de notificações NÃO LIDAS do sino (antes era o de
 * tarefas atrasadas, que confundia). Chamado pelo sino quando a lista muda;
 * com o app fechado, o service worker atualiza a cada push (send-push manda
 * o total de não lidas).
 */
export function sincronizarBadge(naoLidas: number) {
  if (typeof navigator === 'undefined' || !('setAppBadge' in navigator)) return;
  const p = naoLidas > 0 ? navigator.setAppBadge(naoLidas) : navigator.clearAppBadge();
  p.catch(() => { /* sem permissão ou sem suporte */ });
}
