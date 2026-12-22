'use client';
import { track } from '@/lib/telemetry';

/**
 * Notificações — Onda 0 · 4.E
 *
 * Sino no header + painel dropdown. Carrega últimas 50 da pessoa logada
 * (recipient_pessoa_id = currentPessoa.id). Filtros chip por tipo
 * (mention / assignment / status). Click numa notif marca como lida e
 * abre a task associada via useTaskModal.
 *
 * Realtime subscribe no canal `notif-<pessoa-id>` (postgres_changes
 * INSERT). Funciona se publication estiver habilitada (decisão de
 * produto adiada). O code está pronto pra ligar.
 *
 * Inserts em mention/assignment/status_change são responsabilidade do
 * task-modal e calendar/kanban quando salvarem mudanças relevantes —
 * adicionado nos respectivos saves.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useData } from '@/lib/data-store';
import { useTaskModal } from '@/components/task-modal';
import { useToast } from '@/components/toast';
import { createClient } from '@/lib/supabase/client';
import { fmtPostedEm } from '@/lib/format';
import { Icon, type IconName } from '@/components/icons';
import { useClickAway } from '@/lib/use-click-away';
import { fecharAoClicarFora } from '@/lib/clique-fora';
import { sincronizarBadge } from '@/components/badge-sync';
import { ativarPush, desativarPush, estadoPush, sincronizarPush, type EstadoPush } from '@/lib/web-push';
import { notifSummary, type Notif } from '@/lib/notif-texto';

export type { Notif } from '@/lib/notif-texto';

// 4 grupos no sino:
//   all       · tudo
//   mention   · só @mention
//   task      · updates internos (atribuição · status macro · comment do time na sua task)
//   cliente   · updates do cliente (comentou na sua task · respondeu seu comment)
type KindFilter = 'all' | 'mention' | 'task' | 'cliente';

function notifKindGroup(n: Notif): KindFilter | 'other' {
  switch (n.kind) {
    case 'mention':
      return 'mention';
    case 'assigned':
    case 'comment_on_my_task':
    case 'status_change':
      return 'task';
    case 'cliente_comentou':
    case 'cliente_respondeu':
    case 'cliente_aprovou':
    case 'cliente_pediu_ajuste':
    case 'cliente_respondeu_pendencia':
    case 'cliente_pediu_prioridade':
    case 'cliente_nova_solicitacao':
      return 'cliente';
    case 'portal_comentario':
    case 'portal_pendencia':
    case 'portal_resposta_prioridade':
    case 'portal_prioridade_aceita':
    case 'portal_homologar':
    case 'portal_concluida':
    case 'portal_aceita':
    case 'portal_recusada':
      return 'task';
    default:
      return 'other';
  }
}

/** Mapa kind → ícone Lucide. Centraliza o vocabulário visual de notificação. */
const KIND_ICON: Record<string, IconName> = {
  mention: 'mention',
  assigned: 'users',
  comment_on_my_task: 'comment',
  cliente_comentou: 'inbox',
  cliente_respondeu: 'inbox',
  cliente_aprovou: 'check-circle',
  cliente_pediu_ajuste: 'refresh',
  cliente_respondeu_pendencia: 'inbox',
  cliente_pediu_prioridade: 'arrow-up',
  cliente_nova_solicitacao: 'plus',
  portal_comentario: 'comment',
  portal_pendencia: 'alert-triangle',
  portal_resposta_prioridade: 'arrow-up',
  portal_prioridade_aceita: 'arrow-up',
  portal_homologar: 'check-circle',
  portal_concluida: 'check',
  portal_aceita: 'inbox',
  portal_recusada: 'archive',
  status_change: 'refresh',
};

function NotifKindIcon({ kind }: { kind: Notif['kind'] }) {
  const name = KIND_ICON[kind];
  if (!name) return null;
  return <Icon name={name} size={14} />;
}

export function NotifBell() {
  const { currentPessoa, viewerRole } = useData();
  const { openEdit } = useTaskModal();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notif[]>([]);
  const [filter, setFilter] = useState<KindFilter>('all');
  // Seção de lidas inicia colapsada toda vez que abre o painel.
  const [readOpen, setReadOpen] = useState(false);
  // Resumo das não lidas ao abrir o app (só o time): no máximo uma vez por
  // hora cheia do relógio (14h00–14h59…) · notificação nova vai só para o sino
  const [carregadas, setCarregadas] = useState(false);
  const [resumoAberto, setResumoAberto] = useState(false);
  const resumoChecado = useRef(false);
  useEffect(() => {
    if (open) setReadOpen(false);
  }, [open]);

  const sbRef = useRef<ReturnType<typeof createClient> | null>(null);
  if (!sbRef.current) sbRef.current = createClient();
  const sb = sbRef.current;

  const pessoaId = currentPessoa?.id;

  // Load + realtime ao montar / quando pessoa resolver
  useEffect(() => {
    if (!pessoaId) {
      setItems([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const COLS = 'id, recipient_pessoa_id, kind, payload, source_task_id, source_comment_id, criado_em, read_at';
      // As 50 mais recentes (lidas ou não) + todas as não lidas, mesmo as
      // mais antigas: quem acumulou muitas consegue limpar até a última
      const [recentes, naoLidas] = await Promise.all([
        sb.from('notifications').select(COLS).eq('recipient_pessoa_id', pessoaId)
          .order('criado_em', { ascending: false }).limit(50),
        sb.from('notifications').select(COLS).eq('recipient_pessoa_id', pessoaId).is('read_at', null)
          .order('criado_em', { ascending: false }).limit(1000),
      ]);
      if (cancelled) return;
      if (recentes.error) {
        // eslint-disable-next-line no-console
        console.warn('[notif] load failed', recentes.error);
        return;
      }
      const porId = new Map<string, Notif>();
      for (const n of [...((recentes.data as Notif[]) ?? []), ...((naoLidas.data as Notif[]) ?? [])]) porId.set(n.id, n);
      setItems([...porId.values()].sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || '')));
      setCarregadas(true);
    })();

    // Realtime segue desligado (egress, jul/2026). No lugar, consulta leve
    // só das notificações novas: a cada 45s com a aba visível, ao voltar
    // para a aba e ao abrir o sino.
    return () => {
      cancelled = true;
    };
  }, [pessoaId, sb, toast]);

  const itemsRef = useRef<Notif[]>([]);
  itemsRef.current = items;
  const buscarNovas = useCallback(async () => {
    if (!pessoaId || document.visibilityState !== 'visible') return;
    const ultima = itemsRef.current.reduce((m, n) => (n.criado_em > m ? n.criado_em : m), '');
    let q = sb
      .from('notifications')
      .select('id, recipient_pessoa_id, kind, payload, source_task_id, source_comment_id, criado_em, read_at')
      .eq('recipient_pessoa_id', pessoaId)
      .order('criado_em', { ascending: false })
      .limit(50);
    if (ultima) q = q.gt('criado_em', ultima);
    const { data, error } = await q;
    if (error || !data?.length) return;
    setItems((cur) => {
      const ids = new Set(cur.map((n) => n.id));
      const novas = (data as Notif[]).filter((n) => !ids.has(n.id));
      return novas.length ? [...novas, ...cur] : cur;
    });
  }, [pessoaId, sb]);

  useEffect(() => {
    if (!pessoaId) return;
    const id = setInterval(() => void buscarNovas(), 45_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') void buscarNovas();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', onVis);
    };
  }, [pessoaId, buscarNovas]);

  useEffect(() => {
    if (open) void buscarNovas();
  }, [open, buscarNovas]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const unreadCount = useMemo(() => items.filter((n) => !n.read_at).length, [items]);
  // Número no ícone do app = não lidas (só depois de carregar, para não piscar zerado)
  useEffect(() => {
    if (carregadas) sincronizarBadge(unreadCount);
  }, [carregadas, unreadCount]);

  const counts = useMemo(() => {
    const c = { all: 0, mention: 0, task: 0, cliente: 0 };
    for (const n of items) {
      c.all++;
      const g = notifKindGroup(n);
      if (g !== 'other' && g in c) c[g]++;
    }
    return c;
  }, [items]);

  // Splita em duas listas, cada uma ordenada por data desc (mais recente
  // primeiro). A query do load já vem ordenada, mas re-sort defensivo
  // pra inserts realtime + reorder quando marca como lida.
  const { unreadList, readList } = useMemo(() => {
    const base = filter === 'all' ? items : items.filter((n) => notifKindGroup(n) === filter);
    const cmp = (a: Notif, b: Notif) => (b.criado_em || '').localeCompare(a.criado_em || '');
    const unread: Notif[] = [];
    const read: Notif[] = [];
    for (const n of base) {
      if (n.read_at) read.push(n);
      else unread.push(n);
    }
    unread.sort(cmp);
    read.sort(cmp);
    return { unreadList: unread, readList: read };
  }, [items, filter]);

  const markRead = useCallback(
    async (id: string) => {
      const i = items.findIndex((n) => n.id === id);
      if (i < 0) return;
      const prev = items[i];
      if (prev.read_at) return;
      const nowIso = new Date().toISOString();
      setItems((cur) => cur.map((n) => (n.id === id ? { ...n, read_at: nowIso } : n)));
      const { error } = await sb.from('notifications').update({ read_at: nowIso }).eq('id', id);
      if (error) {
        setItems((cur) => cur.map((n) => (n.id === id ? prev : n)));
      }
    },
    [items, sb],
  );

  const markAllRead = useCallback(async () => {
    const ids = items.filter((n) => !n.read_at).map((n) => n.id);
    if (!ids.length) return;
    const nowIso = new Date().toISOString();
    setItems((cur) => cur.map((n) => (n.read_at ? n : { ...n, read_at: nowIso })));
    await sb.from('notifications').update({ read_at: nowIso }).in('id', ids);
  }, [items, sb]);

  const openNotif = useCallback(
    async (n: Notif) => {
      track('notif_open', { task_id: n.source_task_id, props: { tipo: n.kind } });
      // Marca como lida em segundo plano: a tarefa abre na hora, sem esperar o banco
      void markRead(n.id);
      // Solicitação recusada fica arquivada e não abre: o motivo completo
      // já aparece na própria notificação
      if (n.kind === 'portal_recusada') return;
      setOpen(false);
      if (!n.source_task_id) return;
      // Cliente só usa o portal · abre o modal do portal, não o interno
      if (viewerRole === 'cliente') {
        window.dispatchEvent(new CustomEvent('portal:open-task', { detail: n.source_task_id }));
      } else {
        openEdit(n.source_task_id);
      }
    },
    [markRead, openEdit, viewerRole],
  );

  // ── Web Push · notificação do sistema (dez/2026) ───────────────────
  const [push, setPush] = useState<EstadoPush>('carregando');
  const [pushOcupado, setPushOcupado] = useState(false);
  useEffect(() => {
    if (!pessoaId) return;
    let cancelado = false;
    void sincronizarPush(sb).catch(() => { /* sem rede: tenta na próxima abertura */ });
    void estadoPush().then((e) => { if (!cancelado) setPush(e); });
    return () => { cancelado = true; };
  }, [pessoaId, sb]);
  const alternarPush = useCallback(async () => {
    setPushOcupado(true);
    try {
      if (push === 'ativo') {
        await desativarPush(sb);
        track('push_desativado');
        toast.info('Notificações do sistema desligadas neste aparelho.');
      } else {
        await ativarPush(sb);
        track('push_ativado');
        toast.success('Pronto: você vai receber as notificações também pelo sistema.');
      }
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setPush(await estadoPush());
      setPushOcupado(false);
    }
  }, [push, sb, toast]);

  // Clique na notificação do sistema: com o app aberto chega por mensagem do
  // service worker; com o app fechado, pela query ?notif=&tarefa=
  const abrirDoPush = useCallback(
    (notifId: string | null, taskId: string | null, kind: string | null) => {
      track('push_click', { task_id: taskId, props: { tipo: kind } });
      if (notifId) {
        const ja = items.find((x) => x.id === notifId);
        if (ja) void markRead(notifId);
        else void sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', notifId).is('read_at', null);
      }
      if (kind === 'portal_recusada' || !taskId) { setOpen(true); return; }
      if (viewerRole === 'cliente') window.dispatchEvent(new CustomEvent('portal:open-task', { detail: taskId }));
      else openEdit(taskId);
    },
    [items, markRead, sb, viewerRole, openEdit],
  );
  const abrirDoPushRef = useRef(abrirDoPush);
  abrirDoPushRef.current = abrirDoPush;
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { tipo?: string; notifId?: string | null; taskId?: string | null; kind?: string | null } | null;
      if (d?.tipo !== 'notif-click') return;
      abrirDoPushRef.current(d.notifId ?? null, d.taskId ?? null, d.kind ?? null);
    };
    navigator.serviceWorker.addEventListener('message', onMsg);
    return () => navigator.serviceWorker.removeEventListener('message', onMsg);
  }, []);
  const queryLida = useRef(false);
  useEffect(() => {
    if (!carregadas || queryLida.current) return;
    queryLida.current = true;
    const q = new URLSearchParams(window.location.search);
    const notifId = q.get('notif');
    const taskId = q.get('tarefa');
    if (!notifId && !taskId) return;
    q.delete('notif');
    q.delete('tarefa');
    const resto = q.toString();
    window.history.replaceState(null, '', window.location.pathname + (resto ? `?${resto}` : ''));
    const kind = notifId ? (items.find((x) => x.id === notifId)?.kind ?? null) : null;
    abrirDoPush(notifId, taskId, kind);
  }, [carregadas, items, abrirDoPush]);

  // ── Resumo das não lidas ────────────────────────────────────────────
  useEffect(() => {
    if (!carregadas || resumoChecado.current || viewerRole === 'cliente') return;
    resumoChecado.current = true;
    if (!items.some((n) => !n.read_at)) return;
    const CHAVE = 'k360-notif-resumo-hora';
    const d = new Date();
    const horaAtual = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${d.getHours()}`;
    let ultima = '';
    try { ultima = localStorage.getItem(CHAVE) ?? ''; } catch { /* sem storage */ }
    if (ultima === horaAtual) return;
    try { localStorage.setItem(CHAVE, horaAtual); } catch { /* sem storage */ }
    setResumoAberto(true);
    track('notif_resumo', { props: { acao: 'abriu', nao_lidas: items.filter((n) => !n.read_at).length } });
  }, [carregadas, items, viewerRole]);
  const naoLidasResumo = useMemo(
    () => items.filter((n) => !n.read_at).sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || '')),
    [items],
  );
  const fecharResumo = useCallback((acao: string) => {
    setResumoAberto(false);
    track('notif_resumo', { props: { acao } });
  }, []);
  // Dispensou a última: fecha sozinho
  useEffect(() => {
    if (resumoAberto && naoLidasResumo.length === 0) setResumoAberto(false);
  }, [resumoAberto, naoLidasResumo.length]);
  useEffect(() => {
    if (!resumoAberto) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') fecharResumo('ver_depois'); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resumoAberto, fecharResumo]);

  // Click fora fecha · mesmo padrão do ProfileMenu (overlay z-30 não
  // bastava porque header está em z-40+, clicks passavam por cima).
  // Declarado ANTES do early return pra respeitar rules-of-hooks.
  const wrapRef = useClickAway<HTMLDivElement>(() => setOpen(false));

  if (!pessoaId) {
    // Sem auth ainda — não renderiza
    return null;
  }

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn btn-ghost btn-icon relative"
        aria-label="Notificações"
        title="Notificações"
        aria-expanded={open}
      >
        <Icon name="bell" size={16} />
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 min-w-[16px] h-4 rounded-full text-[9px] font-bold text-white px-1 flex items-center justify-center"
            style={{ background: 'var(--danger)' }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="notif-painel fixed md:absolute top-14 md:top-full right-3 md:right-0 md:mt-2 bg-elev border border-line rounded-lg shadow-xl z-40 w-[340px] max-w-[calc(100vw-24px)] max-h-[70dvh] overflow-hidden flex flex-col">
            <div className="px-3 py-2 border-b border-line flex items-center justify-between">
              <div className="font-brand font-semibold text-sm">Notificações</div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="text-[10px] text-muted hover:text-brand-dark"
                  onClick={markAllRead}
                >
                  marcar tudo lido
                </button>
              )}
            </div>
            {push === 'inativo' && (
              <div className="notif-push px-3 py-2 border-b border-line flex items-center gap-2">
                <Icon name="bell" size={14} />
                <span className="text-xs flex-1">Receba estes avisos também como notificação do sistema neste aparelho.</span>
                <button type="button" className="btn btn-primary text-xs" onClick={alternarPush} disabled={pushOcupado}>
                  {pushOcupado ? 'Ativando…' : 'Ativar'}
                </button>
              </div>
            )}
            {push === 'negado' && (
              <div className="notif-push px-3 py-2 border-b border-line text-xs text-muted">
                As notificações estão bloqueadas neste navegador. Para receber, libere nas permissões do site (ícone ao lado do endereço) e recarregue.
              </div>
            )}
            {push === 'iphone-sem-app' && (
              <div className="notif-push px-3 py-2 border-b border-line text-xs text-muted">
                No iPhone, para receber notificações, adicione o app à tela de início (Compartilhar → Adicionar à Tela de Início) e abra por lá.
              </div>
            )}
            {items.length > 0 && viewerRole !== 'cliente' && (
              <div className="px-2 py-1.5 border-b border-line grid grid-cols-4 gap-1">
                {(['all', 'mention', 'task', 'cliente'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    className={`notif-chip justify-center ${filter === k ? 'is-on' : ''}`}
                    onClick={() => setFilter(k)}
                    title={
                      (k === 'all'
                        ? 'Tudo'
                        : k === 'mention'
                          ? 'Menções'
                          : k === 'task'
                            ? 'Updates em tasks · atribuição, mudança de status, comentário do time'
                            : 'Updates do cliente · cliente comentou ou respondeu') + ` · ${counts[k]}`
                    }
                  >
                    <FilterChipIcon kind={k} />
                    <span className="opacity-60 ml-1 shrink-0 text-[11px]">{counts[k]}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1 overflow-y-auto">
              {/* Não-lidas — sempre visíveis no topo, ordenadas data desc */}
              {unreadList.map((n) => (
                <NotifRow key={n.id} n={n} onClick={() => openNotif(n)} />
              ))}

              {/* Lidas — agrupadas em accordion (default colapsado, reset
                  toda vez que abre o painel). Permite revisitar sem
                  poluir o feed principal das não-lidas. */}
              {readList.length > 0 && (
                <div className="border-t border-line">
                  <button
                    type="button"
                    onClick={() => setReadOpen((v) => !v)}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs text-muted hover:bg-bg-elev transition-colors"
                  >
                    <span>
                      Lidas <span className="opacity-60">· {readList.length}</span>
                    </span>
                    <Icon name={readOpen ? 'chevron-down' : 'chevron-right'} size={12} />
                  </button>
                  {readOpen &&
                    readList.map((n) => (
                      <NotifRow key={n.id} n={n} onClick={() => openNotif(n)} />
                    ))}
                </div>
              )}

              {items.length === 0 && (
                <div className="px-4 py-8 text-center text-xs text-muted italic">Sem notificações ainda.</div>
              )}
              {items.length > 0 && unreadList.length + readList.length === 0 && (
                <div className="px-4 py-8 text-center text-xs text-muted italic">Nada nesse filtro.</div>
              )}
            </div>
            {push === 'ativo' && (
              <div className="px-3 py-1.5 border-t border-line flex items-center justify-between text-[11px] text-muted">
                <span>Notificações do sistema ativas neste aparelho</span>
                <button type="button" className="hover:text-brand-dark underline" onClick={alternarPush} disabled={pushOcupado}>
                  desligar
                </button>
              </div>
            )}
        </div>
      )}

      {resumoAberto && (
        <ResumoNotificacoes
          itens={naoLidasResumo}
          onFechar={() => fecharResumo('ver_depois')}
          onAbrir={(n) => {
            track('notif_resumo', { task_id: n.source_task_id, props: { acao: 'abriu_tarefa', tipo: n.kind } });
            setResumoAberto(false);
            void openNotif(n);
          }}
          onDispensar={(n) => {
            track('notif_resumo', { props: { acao: 'dispensou', tipo: n.kind } });
            void markRead(n.id);
          }}
          onDispensarTodas={() => { void markAllRead(); fecharResumo('dispensou_todas'); }}
          onVerTodas={() => { fecharResumo('ver_todas'); setOpen(true); }}
        />
      )}
    </div>
  );
}

/** Mapa filtro de chips → ícone Lucide.
 *  - all: bell (toda notif)
 *  - mention: @ (citação direta)
 *  - task: activity (atividade na task — atribuição, status, comment time)
 *  - cliente: inbox (caixa de entrada do cliente — comentou, respondeu)
 */
const CHIP_ICON: Record<KindFilter, IconName> = {
  all: 'bell',
  mention: 'mention',
  task: 'activity',
  cliente: 'inbox',
};

function FilterChipIcon({ kind }: { kind: KindFilter }) {
  return <Icon name={CHIP_ICON[kind]} size={14} />;
}

function NotifRow({ n, onClick }: { n: Notif; onClick: () => void }) {
  return (
    <button
      type="button"
      className="w-full text-left px-3 py-2.5 border-b border-line last:border-0 hover:bg-brand-tint transition-colors"
      style={
        !n.read_at
          ? { background: 'color-mix(in srgb, var(--brand-tint) 30%, transparent)' }
          : undefined
      }
      onClick={onClick}
    >
      <div className="flex items-start gap-2.5">
        <span className={`notif-kind-icon shrink-0 notif-kind-${n.kind}`} title={String(n.kind)}>
          <NotifKindIcon kind={n.kind} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="notif-tit-linha flex items-center gap-1.5">
            <span
              className="shrink-0 w-1.5 h-1.5 rounded-full"
              style={{ background: n.read_at ? 'transparent' : 'var(--brand)' }}
            />
            <div
              className={`text-sm ${n.kind === 'portal_recusada' ? 'break-words' : 'truncate'} ${
                n.read_at ? 'text-ink-soft' : 'text-ink'
              }`}
            >
              {notifSummary(n)}
            </div>
          </div>
          {n.payload?.preview && (
            <div
              className={`text-xs text-muted mt-0.5 pl-3 ${
                n.kind === 'portal_recusada' ? 'whitespace-pre-wrap break-words' : 'truncate'
              }`}
            >
              {n.payload.preview}
            </div>
          )}
          <div className="text-[10px] font-mono text-muted mt-0.5 pl-3">{fmtPostedEm(n.criado_em)}</div>
        </div>
      </div>
    </button>
  );
}

/** Resumo das notificações não lidas (aparece ao abrir o app, no máximo 1x por hora cheia) */
export function ResumoNotificacoes({
  itens, onFechar, onAbrir, onDispensar, onDispensarTodas, onVerTodas,
}: {
  itens: Notif[];
  onFechar: () => void;
  onAbrir: (n: Notif) => void;
  onDispensar: (n: Notif) => void;
  onDispensarTodas: () => void;
  onVerTodas: () => void;
}) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="notif-resumo-fundo fixed inset-0 z-[55] flex items-start justify-center modal-bg p-4 pt-[12dvh]"
      {...fecharAoClicarFora(onFechar)}
    >
      <div className="notif-resumo bg-elev border border-line rounded-xl shadow-xl w-[680px] max-w-full max-h-[75dvh] flex flex-col overflow-hidden" role="dialog" aria-label="Notificações não lidas">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-sm text-ink">Notificações não lidas</div>
            <div className="text-[11px] text-muted mt-0.5">
              {itens.length} {itens.length === 1 ? 'não lida' : 'não lidas'} · clique para abrir a tarefa
            </div>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={onFechar} aria-label="Fechar">
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="notif-resumo-lista flex-1 overflow-y-auto">
          {itens.slice(0, 8).map((n) => (
            <div key={n.id} className="notif-resumo-linha">
              <div className="min-w-0 flex-1">
                <NotifRow n={n} onClick={() => onAbrir(n)} />
              </div>
              <button
                type="button"
                className="notif-resumo-dispensar"
                onClick={() => onDispensar(n)}
                title="Dispensar: marca como lida e não volta a aparecer aqui"
                aria-label="Dispensar"
              >
                <span className="notif-resumo-dispensar-txt">Dispensar</span>
                <span className="notif-resumo-dispensar-x" aria-hidden><Icon name="x" size={16} /></span>
              </button>
            </div>
          ))}
          {itens.length > 8 && (
            <button type="button" className="w-full px-4 py-2.5 text-xs text-muted hover:text-ink text-left" onClick={onVerTodas}>
              Ver todas no sino · mais {itens.length - 8}
            </button>
          )}
        </div>
        <div className="notif-resumo-rodape px-4 py-3 border-t border-line flex items-center justify-end gap-2">
          <button type="button" className="btn" onClick={onFechar}>Ver depois</button>
          <button type="button" className="btn btn-primary" onClick={onDispensarTodas}>Dispensar todas</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
