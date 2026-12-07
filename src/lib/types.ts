/**
 * Tipos in-memory das entidades — mesmo formato que o app Alpine usa
 * em runtime (camelCase, datas como epoch ms, FKs como '' quando null).
 *
 * Estes tipos representam o estado do client store, NÃO as linhas
 * cruas do banco (essas vivem em src/lib/db/schema.ts). Adapters em
 * src/lib/adapters.ts convertem entre os dois.
 */

export type TaskStatus = 'backlog' | 'andamento' | 'bloqueado' | 'concluido';
export type Prioridade = 'P0' | 'P1' | 'P2' | 'P3';
export type Complexidade = 'alta' | 'media' | 'baixa';
export type Role = 'admin' | 'interno' | 'cliente';

export interface ChecklistItem {
  id?: string;
  /** Texto do item. Campo `body` pra bater com o JSON do DB (convenção do app Alpine). */
  body: string;
  done: boolean;
}

export interface Task {
  id: string;
  /** Número da tarefa, estilo ticket (#00123): único, sequencial, dado pelo banco */
  numero?: number;
  titulo: string;
  /** Lazy: undefined quando não carregada (boot exclui pra payload menor). */
  descricao?: string;
  /** Solução implementada · "entrega" vs "pedido" da descricao. Aparece no
   *  modal só de subetapa ≥ em_homologacao em diante. Usado pelo IA-summary
   *  (B.2/B.3/B.7) pra montar narrativa pedido→entrega. */
  solucaoImplementada?: string;
  /** Valor que a entrega deve gerar como impacto positivo para o cliente.
   *  Lazy junto com descricao. Sub-campo da seção "Descrição" no modal
   *  (Solicitação = descricao · Valor Esperado = este campo). */
  valorEsperado?: string;
  /** Definition of Done — critério de aceite. Obrigatório de escopo_definido+. */
  criterioAceite?: string;
  /** Valor entregue (impacto realizado). Obrigatório ao concluir. */
  valorEntregue?: string;
  /** Prioridade que o cliente sinalizou. Separado de `prioridade` (interna).
   *  Enum: 'alta' · 'media' · 'baixa' · null (não informado). */
  prioridadeSolicitadaCliente?: 'urgente' | 'alta' | 'media' | 'baixa' | null;
  /** Pedido de prioridade do cliente aguardando resposta do time (ms).
   *  Null = sem pedido pendente. Só o time limpa, ao responder. */
  prioridadePedidoEm: number | null;
  /** Prioridade pedida pelo cliente no pedido pendente. Separada de
   *  prioridadeSolicitadaCliente (escolha inicial, na abertura). */
  prioridadePedida: 'urgente' | 'alta' | null;
  /** Data até quando o cliente precisa (opcional no pedido). */
  prioridadePedidoAte: string | null;
  /** Resultado do último pedido de prioridade (o banco define ao fechar). */
  prioridadePedidoResultado?: 'aceito' | 'mantido' | null;
  /** Área técnica (nov/2026) · substitui o escopo com várias opções. */
  areaTecnica?: string | null;
  /** Esforço no momento em que a task saiu do Backlog (o banco grava). */
  esforcoInicial?: number | null;
  /** Primeira prioridade interna da task (P0–P3) · o banco grava e não muda. */
  prioridadeInicial?: string | null;
  prioridadePedidoRespondidoEm?: number | null;
  /** Cliente respondeu a pendência do bloqueio (ms). O time decide se
   *  desbloqueia; limpa ao sair de bloqueado ou com nova pergunta. */
  pendenciaRespondidaEm: number | null;
  /** Motivo capturado quando uma task é reaberta (concluido → outra). */
  motivoReabertura?: string;
  /** UUIDs de tasks que precisam estar concluídas antes desta poder concluir. */
  bloqueadaPorTasks: string[];
  /** Categoria do trabalho · usado em analytics (mix-of-work · churn).
   *  Cliente externo escolhe via PortalNewTaskForm; admin pode reclassificar
   *  na aba Triagem do modal. CHECK constraint no DB. */
  tipoTrabalho: 'bug' | 'feature' | 'discovery' | 'manutencao' | 'admin' | null;
  /** Timestamp da PRIMEIRA entrada em em_homologacao (set por trigger DB).
   *  Usado pra métrica "tempo até aprovação cliente". */
  homologacaoEm: number | null;
  /** Timestamp da aprovação do cliente (RPC) ou auto-set ao concluir
   *  via trigger. Usado pra métrica de tempo de aprovação. */
  aprovadoEm: number | null;
  clienteId: string;
  projetoId: string;
  pessoaId: string;
  /** '' = não revisada (Onda 2.C · força revisão explícita na Triagem). */
  prioridade: Prioridade | '';
  esforco: number;
  complexidade: Complexidade;
  prazo: string;
  status: TaskStatus;
  subetapa: string;
  bloqueadoPor: string;
  visivelCliente: boolean;
  criadoEm: number;
  statusEm: number;
  subetapaEm: number;
  /** Timestamp de quando a task entrou em andamento pela última vez. Null se nunca entrou. */
  andamentoEm: number;
  ordem: number | null;
  checklist: ChecklistItem[];
  reopenCount: number;
  escopo: string[];
  tempoRealHoras: number | null;
  externalSource: string;
  externalId: string;
  arquivadoEm: string | null;
  criadoPorIa: boolean;
  /** Criada pelo cliente externo via Portal (Onda 3.D). Passa pelo mesmo
   *  gate de Triagem que IA — `isPreTriagem` ativa enquanto `triadaEm` null. */
  criadoPorCliente: boolean;
  /** Gate de triagem pra tasks IA · null = aguardando aceitação (escondida
   *  de Backlog/Foco/Kanban/Calendário/Dashboard, visível só em Triagem).
   *  Após aceitar OU rejeitar, recebe timestamp. Tasks não-IA têm null mas
   *  é ignorado (filtro é `criadoPorIa=true AND triadaEm=null`). */
  triadaEm: string | null;
  /** Pessoa que aceitou ou rejeitou a task na triagem (audit trail). */
  triadaPor: string | null;
  /** Preenchido quando task é rejeitada na triagem · "duplicada" /
   *  "fora de escopo" / "spam" / texto livre. */
  motivoArquivamento: string | null;
  privada: boolean;
  /** Linha anônima de task privada (só para análises de quem não a vê) */
  mascarada?: boolean;
  /** Radar do CEO · flag pra marcar tasks importantes que o CEO quer
   *  acompanhar. Só CEO pode ligar/desligar (enforçado por trigger DB
   *  `enforce_radar_ceo_only`). Usado pra filtros, chip visual, e
   *  seção dedicada no Briefing + Standup. */
  radar: boolean;
  /** Status do dispatch pro Salesforce — 'synced' | 'error' | ''. Set por
   *  dispatch-webhook após cada update da task quando external_source=salesforce. */
  webhookSyncStatus: string;
  /** Mensagem de erro do último dispatch falho. */
  webhookSyncError: string;
}

export interface Cliente {
  id: string;
  nome: string;
  tier: string;
  ehInterno: boolean;
  arquivadoEm: string | null;
  /** Privado (só CEO): herda para projetos/tasks */
  privado?: boolean;
  dominios: string[];
  /** Quando true, modal de task NÃO autosalva — usuário precisa clicar Salvar
   *  pra disparar o webhook pro Salesforce. */
  webhookEnabled: boolean;
  /** Hex #RRGGBB usado como background do header do Portal cliente.
   *  Null = default DS (--bg-portal verde Kliente escuro). */
  corPortal: string | null;
  /** 'light' (texto branco) ou 'dark' (texto preto) sobre cor_portal.
   *  Null = light (default). */
  corPortalTexto: 'light' | 'dark' | null;
}

export interface Projeto {
  id: string;
  nome: string;
  clienteId: string;
  slaRespostaHoras: number | null;
  slaEntregaDias: number | null;
  orcamentoHoras: number | null;
  tipo: string;
  arquivadoEm: string | null;
  /** Privado (só CEO): herda para projetos/tasks */
  privado?: boolean;
}

export interface Pessoa {
  id: string;
  nome: string;
  email: string | null;
  user_id: string | null;
  invited_at: string | null;
  role: Role;
  cliente_id: string | null;
  cliente_principal_id: string | null;
  cliente_secundario_id: string | null;
  capacidade_horas_semana: number | null;
  skills: string[] | null;
  senioridade: string | null;
  is_ceo?: boolean;
  /** Gerente de projeto · não conta em cálculos de capacidade/carga/saúde
   *  do time de desenvolvimento. Migration 2026-06-05_pessoa_is_pm.sql. */
  is_pm?: boolean;
  /** Cliente externo · 'leitura' não abre solicitações no portal. */
  acesso_portal?: 'completo' | 'leitura';
  /** Saiu da empresa · some de listas e análises, mantém o histórico. */
  arquivado_em?: string | null;
  /** Não lança horas como rotina: fica fora da média por dia do Timesheet */
  fora_media_horas?: boolean;
}

export interface TimeEntry {
  id: string;
  taskId: string;
  pessoaId: string;
  startedAt: number;
  endedAt: number | null;
  note: string | null;
  criadoEm: number;
  /** Lançamento manual (data + duração): início/fim não são horário real */
  manual?: boolean;
  /** Hora anônima de task privada (só análises/Timesheet de quem não a vê) */
  mascarada?: boolean;
}
