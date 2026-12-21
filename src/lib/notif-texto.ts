/**
 * Texto das notificações (sino e notificação do sistema · Web Push).
 * Sem React nem DOM: também é importado pelo service worker (src/app/sw.ts).
 */

export type NotifKind =
  | 'mention'
  | 'assigned'
  | 'comment_on_my_task'
  | 'cliente_comentou'
  | 'cliente_respondeu'
  | 'status_change';

export type Notif = {
  id: string;
  recipient_pessoa_id: string;
  kind: NotifKind | string;
  payload: { author?: string; cliente?: string; task_id?: string; comment_id?: string; preview?: string; from?: string; to?: string; titulo?: string } | null;
  source_task_id: string | null;
  source_comment_id: string | null;
  criado_em: string;
  read_at: string | null;
};

export function tituloNotif(n: Notif): string {
  return n.payload?.titulo ? `"${n.payload.titulo}"` : 'uma tarefa';
}

export function notifSummary(n: Notif): string {
  const who = n.payload?.author ?? 'alguém';
  switch (n.kind) {
    case 'mention':
      return `${who} te mencionou em uma tarefa`;
    case 'assigned':
      return `${who} te atribuiu a uma tarefa`;
    case 'comment_on_my_task':
      return `${who} comentou em uma tarefa sua`;
    case 'cliente_comentou':
      return `${who} comentou em uma tarefa sua`;
    case 'cliente_respondeu':
      return `${who} respondeu sua mensagem`;
    case 'cliente_aprovou':
      return `${who} aprovou uma entrega`;
    case 'cliente_pediu_ajuste':
      return `${who} pediu ajuste numa entrega`;
    case 'cliente_respondeu_pendencia':
      return `${who} respondeu uma pendência`;
    case 'cliente_pediu_prioridade':
      return `${who} pediu prioridade numa tarefa`;
    case 'cliente_nova_solicitacao':
      return `${who}${n.payload?.cliente ? ` (${n.payload.cliente})` : ''} abriu ${tituloNotif(n)} · aguarda triagem`;
    // Avisos do portal (destinatário: usuário do cliente)
    case 'portal_comentario':
      return `${who} escreveu em ${tituloNotif(n)}`;
    case 'portal_pendencia':
      return `O time precisa de uma resposta sua em ${tituloNotif(n)}`;
    case 'portal_resposta_prioridade':
      return `Seu pedido de prioridade foi respondido em ${tituloNotif(n)}`;
    case 'portal_prioridade_aceita':
      return `Seu pedido de prioridade foi aceito em ${tituloNotif(n)}`;
    case 'portal_homologar':
      return `Entrega pronta para homologar: ${tituloNotif(n)}`;
    case 'portal_concluida':
      return `Tarefa concluída: ${tituloNotif(n)}`;
    case 'portal_aceita':
      return `Sua solicitação foi aceita: ${tituloNotif(n)}`;
    case 'portal_recusada':
      return `Sua solicitação foi recusada: ${tituloNotif(n)}`;
    case 'status_change':
      return `${who} mudou status de uma tarefa sua` + (n.payload?.to ? ` → ${n.payload.to}` : '');
    default:
      return 'nova notificação';
  }
}

/** Título e corpo da notificação do sistema. */
export function notifPush(n: Pick<Notif, 'kind' | 'payload'>): { titulo: string; corpo: string } {
  const titulo = notifSummary(n as Notif);
  const nome = n.payload?.titulo?.trim();
  const preview = n.payload?.preview?.trim();
  const partes: string[] = [];
  if (nome && !titulo.includes(nome)) partes.push(nome);
  if (preview) partes.push(preview);
  return { titulo, corpo: partes.join('\n') };
}
