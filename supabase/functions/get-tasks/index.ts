// Edge Function: get-tasks
// Lista tasks pra automações externas (MCP, Cowork etc.) com filtros flexíveis.
//
// Auth: header X-API-Key (mesma lista de INGEST_API_KEYS).
//
// Método: GET (sem body).
//
// Query params (todos opcionais):
//   ?pessoa=<uuid|nome>         filtra por responsável. Aceita UUID exato ou
//                               nome case-insensitive. Omitir = todas as tasks.
//   ?status=backlog,andamento   filtra por status macro — CSV.
//                               Valores: backlog|andamento|bloqueado|concluido.
//                               Default: exclui 'concluido' (tasks ativas).
//   ?include_concluido=true     inclui tasks concluídas (ignora default acima).
//   ?prazo_de=YYYY-MM-DD        prazo >= data.
//   ?prazo_ate=YYYY-MM-DD       prazo <= data.
//   ?cliente_id=<uuid>          filtra por cliente.
//   ?projeto_id=<uuid>          filtra por projeto.
//   ?limit=50                   máx de tasks retornadas (default 100, máx 200).
//   ?cliente=<nome>             filtra por cliente pelo nome (sem diferenciar maiúsculas).
//   ?q=<texto>                  busca no título e na solicitação (descricao).
//   ?portal=true                só o que o cliente vê no portal: visivel_cliente
//                               = true e não privada (usado pelas caixas de IA).
//
// Campos extras na resposta: descricao, status_em (última mudança de status;
// pra concluídas = data de conclusão), subetapa_em, aprovado_em, bloqueado_por,
// bloqueada_por_tasks (ids das tasks que precisam concluir antes desta).
//
// Resposta 200:
//   {
//     "tasks": [
//       {
//         "id": "...uuid...",
//         "titulo": "Customizar layout",
//         "status": "andamento",
//         "subetapa": "em_desenvolvimento",
//         "prazo": "2026-05-30",         // null se não definido
//         "esforco": 4,                  // null se não definido
//         "prioridade": "P1",            // null se não definida
//         "tipo_trabalho": "feature",    // null se não classificada (bug/feature/discovery/manutencao/admin)
//         "area_tecnica": "automacao",  // configuracao|automacao|canais_ia|marketing|integracao|frontend|consultoria · null
//         "escopo": ["frontend","react"],// legado (antes de nov/2026) · [] se vazio
//         "valor_esperado": "...",       // impacto esperado da entrega · null se vazio
//         "solucao_implementada": "...", // narrativa do que foi entregue · null se vazio
//         "valor_entregue": "...",       // impacto realizado · null se vazio
//         "tempo_real_horas": 5.5,       // horas realmente gastas · null se não registrado
//         "atrasada": false,             // true se prazo < hoje e não concluída
//         "criado_por_ia": false,
//         "criado_em": "2026-05-01T10:00:00Z",
//         "cliente": "Bodytech",         // null se sem cliente
//         "cliente_id": "...uuid...",    // null se sem cliente
//         "projeto": "Sustentação BT",   // null se sem projeto
//         "projeto_id": "...uuid...",    // null se sem projeto
//         "responsavel": "Jéssica",      // null se sem responsável
//         "pessoa_id": "...uuid..."      // null se sem responsável
//       }
//     ],
//     "total": 12
//   }
//
// Use cases típicos (Cowork/MCP):
//   GET /get-tasks?pessoa=jessica@kliente360.com   → semana da pessoa
//   GET /get-tasks?pessoa=<uuid>&prazo_ate=2026-05-25  → urgências do período
//   GET /get-tasks?include_concluido=true&pessoa=<uuid>  → histórico completo

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { acessoDe, podeVerTarefa } from '../_shared/acesso.ts';
// Acesso (x-tasks360-user): tarefa privada (dela, do projeto ou do cliente)
// só sai para o CEO e o responsável; sem o header (automações), vale tudo.

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY  = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const API_KEYS     = (Deno.env.get('INGEST_API_KEYS') || '')
  .split(',').map(s => s.trim()).filter(Boolean);

const STATUS_VALID  = ['backlog', 'andamento', 'bloqueado', 'concluido'];
const UUID_RE       = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE       = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LIMIT     = 1000;
const DEFAULT_LIMIT = 100;

const sb = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
const err = (status: number, code: string, message: string) =>
  json(status, { error: { code, message } });

// Hoje em YYYY-MM-DD (UTC).
function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

Deno.serve(async (req) => {
  if (req.method !== 'GET') return err(405, 'method_not_allowed', 'GET only');

  const apiKey = req.headers.get('x-api-key');
  if (!apiKey || !API_KEYS.includes(apiKey)) {
    return err(401, 'unauthorized', 'invalid or missing X-API-Key');
  }

  const url = new URL(req.url);
  const p   = url.searchParams;

  const email = (req.headers.get('x-tasks360-user') || '').trim().toLowerCase();
  const { data: pessoaChamador } = email
    ? await sb.from('pessoas').select('id, nome, role, is_ceo').ilike('email', email).maybeSingle()
    : { data: null };
  const acesso = acessoDe(email, pessoaChamador);

  // --- ?pessoa ---
  const pessoaParam     = p.get('pessoa');
  let   pessoaIdFilter: string | null = null;

  if (pessoaParam) {
    if (UUID_RE.test(pessoaParam)) {
      pessoaIdFilter = pessoaParam;
    } else {
      // Aceita nome ou e-mail (ilike no campo nome; fallback no email).
      const { data, error: pErr } = await sb
        .from('pessoas')
        .select('id')
        .or(`nome.ilike.${pessoaParam.trim()},email.ilike.${pessoaParam.trim()}`)
        .limit(1)
        .maybeSingle();
      if (pErr) return err(500, 'db_error', pErr.message);
      if (!data) return err(422, 'pessoa_not_found', `pessoa '${pessoaParam}' não encontrada`);
      pessoaIdFilter = (data as { id: string }).id;
    }
  }

  // --- ?status (CSV) ---
  const statusParam     = p.get('status');
  const includeConc     = p.get('include_concluido') === 'true';
  let   statusFilter: string[] | null = null;

  if (statusParam) {
    statusFilter = statusParam.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    for (const s of statusFilter) {
      if (!STATUS_VALID.includes(s)) {
        return err(422, 'invalid_status', `status deve ser uma de: ${STATUS_VALID.join('|')}`);
      }
    }
  }

  // --- ?prazo_de / prazo_ate ---
  const prazoDeParam  = p.get('prazo_de');
  const prazoAteParam = p.get('prazo_ate');
  if (prazoDeParam  && !DATE_RE.test(prazoDeParam))  return err(422, 'invalid_prazo_de',  'prazo_de deve ser YYYY-MM-DD');
  if (prazoAteParam && !DATE_RE.test(prazoAteParam)) return err(422, 'invalid_prazo_ate', 'prazo_ate deve ser YYYY-MM-DD');

  // --- ?cliente_id / projeto_id ---
  const clienteIdParam = p.get('cliente_id');
  const projetoIdParam = p.get('projeto_id');
  if (clienteIdParam && !UUID_RE.test(clienteIdParam)) return err(422, 'invalid_cliente_id', 'cliente_id deve ser UUID');
  // ?cliente=<nome> (cliente_id tem precedência)
  let clienteNomeId: string | null = null;
  const clienteNome = (p.get('cliente') || '').trim();
  if (clienteNome && !clienteIdParam) {
    const { data: cs, error: cErr } = await sb.from('clientes').select('id').ilike('nome', clienteNome).limit(1);
    if (cErr) return err(500, 'db_error', cErr.message);
    if (!cs?.length) return err(422, 'cliente_not_found', `cliente '${clienteNome}' não encontrado; use o nome de get_clientes`);
    clienteNomeId = cs[0].id;
  }
  // ?q=<texto>: título ou solicitação (caracteres de filtro do PostgREST saem)
  const busca = (p.get('q') || '').replace(/[,()*%\\]/g, ' ').trim();
  if (projetoIdParam && !UUID_RE.test(projetoIdParam)) return err(422, 'invalid_projeto_id', 'projeto_id deve ser UUID');

  // --- ?limit ---
  const limitRaw = p.get('limit');
  let limit = DEFAULT_LIMIT;
  if (limitRaw != null) {
    const n = parseInt(limitRaw, 10);
    if (Number.isNaN(n) || n < 1) return err(422, 'invalid_limit', 'limit deve ser inteiro positivo');
    limit = Math.min(n, MAX_LIMIT);
  }

  // --- Filtros de "ruído" pra consumidores tipo standup automation ---
  const excludePrivadas = p.get('exclude_privadas') === 'true';
  const excludeInternos = p.get('exclude_internos') === 'true';
  const radarOnly       = p.get('radar') === 'true';
  const portalOnly      = p.get('portal') === 'true';

  // --- Query principal ---
  // Join via chave estrangeira: clientes, projetos, pessoas.
  let q = sb.from('tasks').select(
    `id, numero, titulo, status, subetapa, prazo, esforco, prioridade, tipo_trabalho, criado_por_ia, criado_em, privada, radar,
     descricao, status_em, subetapa_em, aprovado_em, bloqueado_por, bloqueada_por_tasks,
     escopo, area_tecnica, valor_esperado, solucao_implementada, valor_entregue, tempo_real_horas,
     pessoa_id, cliente_id, projeto_id,
     clientes ( nome, eh_interno, privado ),
     projetos ( nome, privado ),
     pessoas:pessoa_id ( nome )`,
  ).is('arquivado_em', null);

  if (excludePrivadas) q = q.eq('privada', false);
  if (radarOnly) q = q.eq('radar', true);
  if (portalOnly) {
    q = q.eq('visivel_cliente', true).eq('privada', false)
      // Sugestão da IA ainda não triada não existe para o cliente
      .or('criado_por_ia.is.null,criado_por_ia.eq.false,triada_em.not.is.null');
  }

  // Filtro por status.
  // Se ?status explícito → usa exatamente esses.
  // Se ?include_concluido=true e sem ?status → tudo.
  // Default: exclui 'concluido'.
  if (statusFilter) {
    q = q.in('status', statusFilter);
  } else if (!includeConc) {
    q = q.neq('status', 'concluido');
  }

  if (pessoaIdFilter) q = q.eq('pessoa_id', pessoaIdFilter);
  if (clienteIdParam) q = q.eq('cliente_id', clienteIdParam);
  if (clienteNomeId) q = q.eq('cliente_id', clienteNomeId);
  // "#00123", "00123" ou "123" também buscam pelo número da tarefa
  const buscaNumero = /^#?\d+$/.test(busca) ? Number(busca.replace('#', '')) : null;
  if (busca) {
    q = buscaNumero
      ? q.or(`numero.eq.${buscaNumero},titulo.ilike.*${busca}*`)
      : q.or(`titulo.ilike.*${busca}*,descricao.ilike.*${busca}*`);
  }
  if (projetoIdParam) q = q.eq('projeto_id', projetoIdParam);
  if (prazoDeParam)   q = q.gte('prazo', prazoDeParam);
  if (prazoAteParam)  q = q.lte('prazo', prazoAteParam);

  // Ordem: P0 primeiro, depois prazo asc (nulls last), depois mais antiga.
  q = q
    .order('prioridade', { ascending: true, nullsFirst: false })
    .order('prazo', { ascending: true, nullsFirst: false })
    .order('criado_em', { ascending: true })
    .limit(limit);

  const { data: tasks, error: tErr } = await q;
  if (tErr) return err(500, 'db_error', tErr.message);

  const today = todayIso();

  type Raw = {
    id: string; numero: number | null; titulo: string; status: string; subetapa: string | null;
    prazo: string | null; esforco: number | null; prioridade: string | null;
    tipo_trabalho: string | null; criado_por_ia: boolean; criado_em: string;
    privada: boolean;
    radar: boolean;
    descricao: string | null;
    status_em: string | null;
    subetapa_em: string | null;
    aprovado_em: string | null;
    bloqueado_por: string | null;
    bloqueada_por_tasks: string[] | null;
    escopo: string[] | null;
    area_tecnica: string | null;
    valor_esperado: string | null;
    solucao_implementada: string | null;
    valor_entregue: string | null;
    tempo_real_horas: number | null;
    pessoa_id: string | null; cliente_id: string | null; projeto_id: string | null;
    clientes: { nome: string; eh_interno: boolean; privado: boolean } | null;
    projetos: { nome: string; privado: boolean } | null;
    pessoas:  { nome: string } | null;
  };

  // Filtro server-side por eh_interno (PostgREST não suporta where em
  // tabela joined de forma trivial · filtramos client-side aqui).
  const filtered = (tasks as unknown as Raw[]).filter(t => {
    if (excludeInternos && t.clientes?.eh_interno === true) return false;
    if (!podeVerTarefa(acesso, {
      privada: t.privada, pessoa_id: t.pessoa_id,
      cliente_privado: t.clientes?.privado, projeto_privado: t.projetos?.privado,
    })) return false;
    return true;
  });

  const out = filtered.map(t => ({
    id:           t.id,
    numero:       t.numero,
    titulo:       t.titulo,
    status:       t.status,
    subetapa:     t.subetapa,
    prazo:        t.prazo,
    esforco:      t.esforco,
    prioridade:   t.prioridade,
    tipo_trabalho: t.tipo_trabalho,
    privada:      t.privada === true,
    radar:        t.radar === true,
    descricao:    t.descricao,
    status_em:    t.status_em,
    subetapa_em:  t.subetapa_em,
    aprovado_em:  t.aprovado_em,
    bloqueado_por: t.bloqueado_por,
    bloqueada_por_tasks: t.bloqueada_por_tasks ?? [],
    area_tecnica: t.area_tecnica,
    escopo:       t.escopo ?? [],
    valor_esperado:       t.valor_esperado,
    solucao_implementada: t.solucao_implementada,
    valor_entregue:       t.valor_entregue,
    tempo_real_horas:     t.tempo_real_horas,
    atrasada:     !!(t.prazo && t.status !== 'concluido' && t.prazo < today),
    criado_por_ia: t.criado_por_ia,
    criado_em:    t.criado_em,
    cliente:      t.clientes?.nome ?? null,
    cliente_id:   t.cliente_id,
    projeto:      t.projetos?.nome ?? null,
    projeto_id:   t.projeto_id,
    responsavel:  t.pessoas?.nome ?? null,
    pessoa_id:    t.pessoa_id,
  }));

  return json(200, { tasks: out, total: out.length });
});
