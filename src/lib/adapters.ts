/**
 * Adapters DB row → objeto in-memory (camelCase, ms, '' pra FK null).
 * Portado de lib/adapters.js do app Alpine. Mantém o mesmo shape em
 * runtime pra reuso de helpers (task-utils) e lógica idêntica de UI.
 */

import type { Cliente, Projeto, Pessoa, Task, TimeEntry, Complexidade, Prioridade, TaskStatus } from './types';

type Row = Record<string, unknown>;

const str = (v: unknown): string => (v == null ? '' : String(v));
const num = (v: unknown): number => Number(v) || 0;
const numNull = (v: unknown): number | null => (v == null || v === '' ? null : Number(v));
const arr = <T>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
const dateMs = (v: unknown): number => (v ? new Date(v as string).getTime() : 0);
const dateIso = (v: unknown): string | null => (v ? String(v) : null);

export function taskFromDb(r: Row): Task {
  return {
    id: str(r.id),
    numero: typeof r.numero === 'number' ? r.numero : undefined,
    titulo: str(r.titulo),
    // descricao + solucaoImplementada: lazy — preservam undefined quando
    // não vieram no SELECT (TASK_LIGHT_COLS exclui ambos pra payload menor).
    descricao: r.descricao === undefined ? undefined : str(r.descricao),
    solucaoImplementada: r.solucao_implementada === undefined
      ? undefined
      : str(r.solucao_implementada),
    valorEsperado: r.valor_esperado === undefined ? undefined : str(r.valor_esperado),
    criterioAceite: r.criterio_aceite === undefined ? undefined : str(r.criterio_aceite),
    valorEntregue: r.valor_entregue === undefined ? undefined : str(r.valor_entregue),
    prioridadeSolicitadaCliente: (r.prioridade_solicitada_cliente as Task['prioridadeSolicitadaCliente']) ?? null,
    prioridadePedidoEm: r.prioridade_pedido_em ? new Date(r.prioridade_pedido_em as string).getTime() : null,
    prioridadePedida: (r.prioridade_pedida as Task['prioridadePedida']) ?? null,
    prioridadePedidoAte: r.prioridade_pedido_ate ? String(r.prioridade_pedido_ate) : null,
    prioridadePedidoResultado: (r.prioridade_pedido_resultado as Task['prioridadePedidoResultado']) ?? null,
    prioridadeInicial: (r.prioridade_inicial as string) ?? null,
    areaTecnica: (r.area_tecnica as string) ?? null,
    esforcoInicial: r.esforco_inicial == null ? null : Number(r.esforco_inicial),
    prioridadePedidoRespondidoEm: r.prioridade_pedido_respondido_em
      ? new Date(r.prioridade_pedido_respondido_em as string).getTime()
      : null,
    pendenciaRespondidaEm: r.pendencia_respondida_em ? new Date(r.pendencia_respondida_em as string).getTime() : null,
    motivoReabertura: r.motivo_reabertura === undefined ? undefined : (r.motivo_reabertura as string | null) ?? undefined,
    bloqueadaPorTasks: arr<string>(r.bloqueada_por_tasks),
    tipoTrabalho: (r.tipo_trabalho as Task['tipoTrabalho']) ?? null,
    // Diferente dos timestamps legados, estes ficam null quando ausentes
    // (não 0) — o front usa truthy-check direto e 0 vazaria como "render
    // 0" em JSX (`{aprovadoEm && ...}` rendia "0" antes desse fix).
    homologacaoEm: r.homologacao_em ? new Date(r.homologacao_em as string).getTime() : null,
    aprovadoEm: r.aprovado_em ? new Date(r.aprovado_em as string).getTime() : null,
    clienteId: str(r.cliente_id),
    projetoId: str(r.projeto_id),
    pessoaId: str(r.pessoa_id),
    // '' = não revisada · default antigo era 'P2' silencioso (Onda 2.C)
    prioridade: (r.prioridade as Prioridade) || '',
    esforco: num(r.esforco),
    complexidade: ((r.complexidade as Complexidade) || 'media'),
    prazo: str(r.prazo),
    status: ((r.status as TaskStatus) || 'backlog'),
    subetapa: str(r.subetapa) || 'backlog',
    bloqueadoPor: str(r.bloqueado_por),
    visivelCliente: r.visivel_cliente !== false,
    criadoEm: dateMs(r.criado_em),
    statusEm: dateMs(r.status_em),
    subetapaEm: dateMs(r.subetapa_em),
    andamentoEm: dateMs(r.andamento_em),
    ordem: numNull(r.ordem),
    // Normaliza itens salvos com chave `text` (bug temporário do preview
    // pré-v1.02.161) pra `body` — convenção do app Alpine + DB.
    checklist: arr<Record<string, unknown>>(r.checklist).map((c) => ({
      id: c.id as string | undefined,
      body: (c.body ?? c.text ?? '') as string,
      done: c.done === true,
    })),
    reopenCount: num(r.reopen_count),
    escopo: arr<string>(r.escopo),
    tempoRealHoras: numNull(r.tempo_real_horas),
    externalSource: str(r.external_source),
    externalId: str(r.external_id),
    arquivadoEm: dateIso(r.arquivado_em),
    criadoPorIa: r.criado_por_ia === true,
    criadoPorCliente: r.criado_por_cliente === true,
    triadaEm: dateIso(r.triada_em),
    triadaPor: str(r.triada_por),
    motivoArquivamento: str(r.motivo_arquivamento),
    privada: r.privada === true,
    radar: r.radar === true,
    webhookSyncStatus: str(r.webhook_sync_status),
    webhookSyncError: str(r.webhook_sync_error),
  };
}

export function clienteFromDb(r: Row): Cliente {
  const corTxt = r.cor_portal_texto;
  return {
    id: str(r.id),
    nome: str(r.nome),
    tier: str(r.tier),
    ehInterno: r.eh_interno === true,
    arquivadoEm: dateIso(r.arquivado_em),
    privado: r.privado === true,
    dominios: arr<string>(r.dominios),
    webhookEnabled: r.webhook_enabled === true,
    corPortal: r.cor_portal ? String(r.cor_portal) : null,
    corPortalTexto: corTxt === 'light' || corTxt === 'dark' ? corTxt : null,
  };
}

export function projetoFromDb(r: Row): Projeto {
  return {
    id: str(r.id),
    nome: str(r.nome),
    clienteId: str(r.cliente_id),
    slaRespostaHoras: numNull(r.sla_resposta_horas),
    slaEntregaDias: numNull(r.sla_entrega_dias),
    orcamentoHoras: numNull(r.orcamento_horas),
    tipo: str(r.tipo),
    arquivadoEm: dateIso(r.arquivado_em),
    privado: r.privado === true,
  };
}

export function pessoaFromDb(r: Row): Pessoa {
  return {
    id: str(r.id),
    nome: str(r.nome),
    email: (r.email as string) ?? null,
    user_id: (r.user_id as string) ?? null,
    invited_at: (r.invited_at as string) ?? null,
    role: ((r.role as Pessoa['role']) || 'interno'),
    cliente_id: (r.cliente_id as string) ?? null,
    cliente_principal_id: (r.cliente_principal_id as string) ?? null,
    cliente_secundario_id: (r.cliente_secundario_id as string) ?? null,
    capacidade_horas_semana: numNull(r.capacidade_horas_semana),
    skills: (r.skills as string[]) ?? null,
    senioridade: (r.senioridade as string) ?? null,
    is_ceo: r.is_ceo === true,
    is_pm: r.is_pm === true,
    acesso_portal: r.acesso_portal === 'leitura' ? 'leitura' : 'completo',
    arquivado_em: (r.arquivado_em as string) ?? null,
    fora_media_horas: r.fora_media_horas === true,
  };
}

export function timeEntryFromDb(r: Row): TimeEntry {
  return {
    id: str(r.id),
    taskId: str(r.task_id),
    pessoaId: str(r.pessoa_id),
    startedAt: dateMs(r.started_at),
    endedAt: r.ended_at ? new Date(r.ended_at as string).getTime() : null,
    note: r.note ? String(r.note) : null,
    criadoEm: dateMs(r.criado_em),
    manual: r.manual === true,
  };
}

/** Colunas leves carregadas no boot. `descricao` é lazy (modal puxa). */
export const TASK_LIGHT_COLS =
  'id,numero,titulo,cliente_id,projeto_id,pessoa_id,prioridade,prioridade_solicitada_cliente,prioridade_pedido_em,prioridade_pedido_ate,prioridade_pedida,prioridade_pedido_resultado,prioridade_pedido_respondido_em,prioridade_inicial,area_tecnica,esforco_inicial,pendencia_respondida_em,tipo_trabalho,esforco,complexidade,prazo,status,subetapa,bloqueado_por,bloqueada_por_tasks,visivel_cliente,criado_em,status_em,subetapa_em,andamento_em,homologacao_em,aprovado_em,ordem,checklist,reopen_count,escopo,tempo_real_horas,external_source,external_id,arquivado_em,criado_por_ia,criado_por_cliente,triada_em,triada_por,motivo_arquivamento,privada,radar,webhook_sync_status,webhook_sync_error';
