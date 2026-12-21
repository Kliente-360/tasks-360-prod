# STATUS.md — estado vivo do roadmap

> Fonte única de verdade do estado atual. Ler/atualizar todo começo de sessão relevante.
> `ROADMAP.md` = arquivo histórico imutável — não editar para refletir estado corrente.
>
> **Versão**: v1.03.281 · **Atualizado**: 05/11/2026 · branch `main`

---

## ✅ Marcos concluídos

### Cutover (jun/2026)
- ✅ Vercel + Netlify fallback + Realtime publication ativada
- ✅ JWT 1h + refresh token via `TOKEN_REFRESHED`
- ✅ `usage_events` + `task_dependencies` + `task_status_history` dropadas
- ✅ Alpine no Netlify desativado

### Pós-cutover (jun/2026)
- ✅ Dashboard cockpit operacional (mai/2026)
- ✅ Briefing executivo + colapsável + conquistas W-1 (mai/2026)
- ✅ Portal cliente v2 portado pro Next (jun/2026)
- ✅ Calendário · filtro de Status
- ✅ Bloqueado exige `bloqueadoPor` + comentário inline
- ✅ Kliente 360 · só admin cria task neste cliente
- ✅ Escopo da task + skills da pessoa (matching no dropdown)
- ✅ Briefing · disciplina de comentário + dot de novo comentário
- ✅ Cronômetro start/stop + aba Timesheet
- ✅ Mobile FAB + Badge PWA (atrasadas)
- ✅ Tasks criadas por IA · chip 🤖 + filtros
- ✅ Notificações por tipo (mention/assigned/status/cliente_respondeu)
- ✅ Audit completo · stack 100% homogêneo · Drizzle removido · Cadastros 75% mais rápido (v1.02.226–229)
- ✅ Docs HOWTO + ONBOARDING atualizados pós-cutover (v1.02.230)

### Ciclo redesign DS (jun/2026 · v1.03.001 → v1.03.042)
Bump MINOR 02→03 marcou o fechamento desse ciclo. Concluídos:
- ✅ **A.1 · Design system aplicado** · tokens DS (Inter + JetBrains Mono, verde editorial #007A3D, aperture com gradiente horário, frosted-glass header), ícones Lucide via `<Icon>` wrapper, modais task/cadastros, dark mode global auditado (zero cores Tailwind hardcoded fora do permitido)
- ✅ **A.2 · FilterBar único** · componente padrão em Backlog/Kanban/Calendário/Dashboard/Timesheet, search 150px + 4 selects 150px largura fixa, X (Limpar) sempre presente como último elemento, leftSlot pra Kanban (toggle) e Calendário (setas de mês), busca full-text em todos os campos, gramática fixa
- ✅ **A.10 · Cadastros · tabelas com colunas plenas** · Clientes (Cliente·Tier·Domínios·Cor Portal·Cor Texto·Projetos·Tarefas), Projetos (Projeto·Cliente·Tipo·SLA Resp·Entrega·Orçamento·Tarefas), Pessoas (Nome·Email·Papel·Principal·Secundário·Senioridade·Capacidade) + subabas DS
- ✅ **Login** · split-screen escuro com aperture marca d'água (≥900px), form solo com marca no topo (<900px), copy do time aplicada
- ✅ **Mobile shell + 5 telas (Steps 1-3e)** · header reduzido, bottom tab bar fixa com 5 abas (Briefing·Foco·Backlog·Dashboard·Portal), CSS port das classes m-*/tcard/sheet/detail, telas Foco/Backlog/Dashboard/Briefing adaptadas com cards próprios, Portal polish (esconde storytelling em mobile). Task modal full-screen mobile **NÃO** entregue ainda (Step 4 isolado por causa do crash em v1.03.009)
- ✅ **Notif system DS pass** · SVGs inline trocados por `<Icon>` Lucide, tokens semânticos
- ✅ **Vercel só main** · `vercel.json` com `ignoreCommand` bloqueia preview builds
- ✅ **Cards primeira-linha padronizados em 116px** · min-h uniforme + content centralizado em todas as tabs (Foco/Backlog/Dashboard/Timesheet); 2ª linha nasce no mesmo Y
- ✅ **Webhook gate ajustado** · só dispara pra clientes com `webhook_enabled=true` (VB/CTF) E comments com `visivel_cliente=true`. Notas internas não vazam pro Salesforce
- ✅ **Dark mode finalizado** (v1.03.027-029) · aliasou os tokens novos do DS (`--green*`, `--fg*`, `--bg-app`, `--bg-alt`, `--line-soft`, `--danger-soft`, `--warn-soft`) pros equivalentes brand/ink/surface já existentes no dark; header frosted-glass com tonalidade dark correta; profile menu fecha ao clicar fora via `useClickAway` (overlay z-30 não bastava contra header z-40)
- 🟡 **A.14 · Card de task unificado (PARCIAL · só técnico)** (v1.03.032-038, 8 PRs) · sub-primitivas `<PriChip>`/`<TaskAvatar>`/`<PrazoLabel>`/`<TagIA>` extraídas + wrapper `<TaskCard>` criado, mas UI ficou idêntica ao que já era. A unificação VISUAL ficou pendente — virou A.17 (replanjar do zero)
- ✅ **A.11 · Briefing × Dashboard · clarear papel** (v1.03.041-042) · Velocidade da operação migrou do Briefing pro Dashboard. Briefing = leitura editorial (alertas + clientes em atenção + conquistas). Dashboard = números (Velocidade da operação + Entregas + Calendário + Carga por pessoa + Atenção). Card "Lead time" substituído por "Throughput W-0" com projeção; meta 8→25/sem; Ciclo e % no prazo agora com delta vs 30d anteriores
- ✅ **Calendário · concluídas visíveis** (v1.03.041) · filtro default 'abertas'→'todas' + cor distintiva (verde clarinho desbotado + line-through) em vez de cinza que confundia com backlog
- ✅ **A.4 · Triagem obrigatória pra IA** (v1.03.043-055) · campos `triada_em`/`triada_por`/`motivo_arquivamento` em tasks · `isPreTriagem(t)` filtra IA pré-triagem de todas as telas (Backlog/Foco/Kanban/Calendário/Dashboard/Briefing) · aba Triagem mostra Aceitar/Rejeitar com gate dos 5 campos + `RejectPopover` com motivos predefinidos · counter (bolinha vermelha) na aba Triagem do header com count total de pendências
- ✅ **Triagem · reformulação completa** (v1.03.056-059) · 5 campos críticos universais (cliente·projeto·resp·prazo·esforço) com gate por subetapa (prazo/esforço só ≥ escopo_definido); 6 pills de filtro com counts dinâmicos; inline edit em TODAS as tasks (não só IA); modo manual com botão Salvar; bulk + checkboxes removidos (triagem é one-by-one); inputs com largura fixa + ícones do FilterBar; **edição pendente** (não autosave) — só persiste ao clicar Aceitar/Salvar, fila estável durante edição; sort default = criadoEm DESC
- ✅ **Fix filtro Prazo no Kanban** (v1.03.056) · setter ignorava key 'prazo'; estendido `matchesPrazoFilter` pra suportar 'hoje' e 'sem' alinhando com FilterBar padrão
- ✅ **RLS Kliente 360 · interno owner** (v1.03.060-066) · admin vê tudo, interno vê tasks de cliente não-interno OU onde é responsável; novo helper `app_is_admin()`; FilterBar replicou o gate de Projeto desabilitado até selecionar Cliente; data-store frontend alinhado (filtro espelho antigo cortava a task antes do render)
- ✅ **NAV role-filter + Export gate + Onboarding** (v1.03.065) · NAV desktop estava vazando Briefing/Triagem/Cadastros pra interno e cliente; Export icon escondido pra não-admin; Onboarding no menu perfil disponível pra todo staff
- ✅ **Timer · subetapa em_definicao em diante** (v1.03.064) · seletor antes filtrava só status='andamento'; agora aceita rank ≥ 1 (em_definicao→em_implantacao), exclui backlog/bloqueado/concluido
- ✅ **Pessoa desativada some de dropdowns** (v1.03.068) · filtro `invited_at !== null` em todos os pontos que listam staff atribuível (FilterBar, Triagem, task modal, mention resolution)
- ✅ **Backlog/Kanban · chip Xd + frase nesta etapa unificados** (v1.03.069) · chip duplicado removido; nova frase única "X dias nesta etapa" baseada em subetapaEm (fonte unificada `etapaTempoDays`), com cor por threshold ≥7d âmbar / ≥14d vermelho, só de em_definicao em diante exceto concluído
- ✅ **Notifications · sistema completo** (v1.03.070-073) · fix lazy promise (`.then()` faltando), implementação de `cliente_comentou` + `cliente_respondeu` do Portal, NotifBell com 4 grupos (Todas · Menção · Updates em tasks · Updates do cliente), ícones bell/mention/activity/inbox, RLS apertada (SELECT só recipient, UPDATE só recipient, INSERT authenticated, DELETE bloqueado), click-outside fecha o sino
- ✅ **A.18 · Meu Foco redesign** (v1.03.075-077) · 6 contextos de atenção + checkbox "feito hoje" por task com persistência `localStorage` key `kliente360-foco-done-<YYYY-MM-DD>` (purge automático ao virar o dia) · linha única + motivo picklist + botões no topo; desktop ganhou mesma anatomia do mobile (inline-edit fluido); HOWTO + ONBOARDING atualizados (v1.03.078)

### Mobile · reestruturação completa (jun/2026 · v1.03.079 → v1.03.103)

Decisão de arquitetura consolidada — **não é bottom-tab-bar**, é layout específico por rota:

#### Arquitetura mobile definitiva
| Rota | Mobile | Desktop |
|---|---|---|
| `/resumo` | ✅ Carrossel (swipe ↔ Backlog) | — (não existe) |
| `/backlog` | ✅ BacklogMobilePanel | ✅ Tabela + FilterBar |
| `/foco`, `/kanban`, `/calendario`, `/triagem`, `/briefing`, `/dashboard`, `/timesheet`, `/cadastros` | — (desktop-only) | ✅ |
| `/portal` | 🔜 futuro | ✅ |

#### Entregues nesta sessão
- ✅ **MobileTabShell** · carrossel circular Resumo ↔ Backlog para admin mobile — DOM direto (zero React state durante swipe), 2 slots abs/rel, scroll reset no commit, `history.replaceState` pra URL sync. `SwipeNav` anterior removido.
- ✅ **Resumo executivo mobile** · `m-pagetitle` com data e count de alertas; tela termina onde terminam os componentes (altura natural, não estica com Backlog)
- ✅ **Backlog mobile (BacklogMobilePanel)** · filtro RLS por `currentPessoa` (mostra só tarefas do usuário), search `font-size:16px` (anti-zoom iOS), bottom sheet com 5 filtros (Cliente · Projeto · Status · Prioridade · Prazo) + botão de sort ↑↓ em cada campo, sort padrão `criadoEm DESC`
- ✅ **Filtro Projeto mobile** · sempre visível, desabilitado + opacidade 0.45 sem cliente selecionado
- ✅ **Botão Limpar fixo** · largura 52px pré-definida (não desloca a bar), ícone X + count com `visibility:hidden` quando vazio, vermelho ao ativar — espelho exato do `.fselect.clear` desktop. Layout: `[Buscar] [Filtro] [X n]`
- ✅ **PWA** · `start_url` → `/resumo` (abre no carrossel), `padding-top: env(safe-area-inset-top)` no `.hdr-v2` (header não cortado em iOS standalone), ícone 512px com `purpose: "any maskable"`, `theme-color` com variante dark `#111827`
- ✅ **Dead code removido** · `SwipeNav` (211 linhas), 3 blocos legacy `display:none` no Backlog (~265 linhas), state vars órfãs (`moreOpen`/`sortPanelOpen`/`filtersOpen`/`activeFiltersCount`), CSS `.m-tabbar`/`.m-tab` (tab bar que não existe mais), `.m-pill`/`.m-pills` (chips substituídos pelo clear button)

#### Entregues nesta sessão (mobile modal — jun/2026 · v1.03.104 → v1.03.115)
- ✅ **Modal de task mobile** · dual-render CSS `data-tab` (sem `matchMedia`), tabs **Detalhes** + **Conversa**, painel esquerdo simplificado, painel direito = conversa full
- ✅ **Detalhes simplificados** · grid 2 colunas: Cliente/Projeto · Status/Prazo · Previsto(h)/Realizado(h) + Descrição full-width. Campos desktop (Responsável, Prioridade, Complexidade, Checklist, Visível ao cliente, Bloqueado por, Escopo, Privacidade) ficam `hidden md:block`
- ✅ **Prazo mobile** · `type="text"` com `inputMode="numeric"`, exibe `dd/mm/aaaa` (evita o "12 de jun. de 2026" quebrando linha), converte pra ISO no `onBlur`
- ✅ **Privada** · checkbox `isCEO` ao final do formulário mobile (espelho da seção Privacidade desktop)
- ✅ **Header mobile limpo** · só título da task — chips (IA, prioridade, prazo, cliente, reaberta, arquivada) e `.tmodal-head-right` (autosave, copy, fechar ×) ocultados via CSS `display:none !important` no bloco `@media (max-width:767px)`
- ✅ **Profile menu** · ícone `sliders` no item Cadastros; link Backlog mobile-only acima de Cadastros

### Pós-mobile (jun/2026 · v1.03.119 → v1.03.122)
- ✅ **Portal cliente · admin-only** (v1.03.119) · aba do Portal no desktop restrita a `role=admin`; removida de interno/cliente
- ✅ **Portal no carrossel mobile** (v1.03.119) · MobileTabShell expandido de 2 para 3 slots (Resumo · Backlog · Portal), carrossel circular com lógica modular `(idx ± 1) % N`. Admin mobile pode swipear até o Portal
- ✅ **Backlog mobile · pill "minhas"** (v1.03.120) · admin vê pill toggle no cabeçalho do Backlog mobile; padrão = filtrado pelas próprias tasks; clica pra ver todas. Interno: sem pill, sempre só as próprias tasks
- ✅ **Modal mobile · campo Responsável** (v1.03.121) · select Responsável abaixo de Descrição no modal mobile; desabilitado para interno, editável para admin
- ✅ **Fix build · isAdmin não desestruturado** (v1.03.122) · `BacklogMobilePanel` listava `isAdmin` no tipo mas não na desestruturação de parâmetros → TS2304 quebrava CI/Vercel; corrigido
- ✅ **A.16 · Bulk actions redesign** (v1.03.123-127) · BulkBar do Backlog reformulada no padrão DS: novo componente `BulkSelect` espelhando `.fselect` da FilterBar (mesma anatomia visual, mesma família de tokens), ordem de campos consolidada (cliente → projeto → responsável → prazo → prioridade → previsto → realizado), ícones `hourglass`/`timer` em previsto/realizado, seleção limpa automaticamente ao salvar/arquivar/excluir/abrir modal
- ✅ **Meu Foco · flat list + OR pills** (v1.03.127) · revisão do A.18: substitui as 6 seções colapsáveis por uma lista única deduplicada (cada task aparece UMA vez sob seu contexto primário), 7 pills filtro (atrasada · pra hoje · bloqueada · sem esforço · sem hora · sem comentário · P0/P1) com OR entre contextos + AND com prio, sort: ctxIdx → prio asc → prazo asc. Componente `FocoSection` removido por completo
- ✅ **Icon/emoji fixes globais** (v1.03.127) · 🔒 e 🤖 vira `<Icon name="lock"/>` e `<Icon name="bot"/>` em Foco/Kanban/Backlog/task-modal/TagIA. Action bars de Triagem/Foco trocam ícones de esforço (timer→hourglass) e horas reais (history→timer). Triagem com densidade reduzida (spacing dos cards menor)
- ✅ **Code review · dead code cleanup** (v1.03.134) · auditoria pós-A.18/Triagem/Bulk com knip. Removidos 1 arquivo (`use-filters.ts`), 9 funções não usadas, 16 types órfãos viraram locais, 2 menu items obsoletos (ExportCsvMenuItem, ThemeMenuItem). `postcss-load-config` declarado como devDep. `knip.json` criado pra futuras auditorias. Apagados: `docs/design_handoff_*/`, `docs/revisao-onboarding/`. Esvaziados (mantidas pastas): `supabase/migrations/applied/`, `supabase/seeds/`. Total: 119 arquivos / −9.734 linhas
- ✅ **Reorg de gestão** (v1.03.135) · `ROADMAP.md`, `STATUS.md`, `KPIS.md` movidos pra `docs/gestao/`. `CLAUDE.md` mantido na raiz (auto-load do Claude Code). README + CLAUDE atualizados com novos paths
- ✅ **Foco · Save/Resolver regra unificada** (v1.03.136) · 2 bugs corrigidos: (1) comentar task em "Sem comentário" não dropava o card — `useLastCommentByTask` agora expõe `markCommented(taskId)` pra optimistic update; (2) Save de Bloqueada com motivo+comment ficava disabled — gate "mudar subetapa" removido, agora bloqueadas com subetapa kept = bloqueado exige só comentário. Novo helper `matchesContext` decide pós-save entre 'mark resolved' (still matches → stays visible) e 'drops naturally' (criterion broke). Propagação local de status macro via `SUB_TO_MACRO` pra `bloqueadas`/`sem_horas` re-avaliarem instantaneamente sem refetch
- ✅ **Foco · multi-pill no card + realtime payload parcial** (v1.03.138-139) · cards de tasks que batem múltiplos contextos (ex: pra hoje + bloqueada) mostram todos os chips. Realtime: bug do `taskFromDb` gutando tasks em UPDATE corrigido via (a) `replica identity full` em 6 tabelas (migration); (b) merge defensivo no realtime handler usando novo `COL_TO_FIELD` (snake→camel). Backlog e Foco agora refletem updates externos sem refresh
- ✅ **SF webhook · trigger functions chamavam dispatch_webhook com 2 args, era 3** (v1.03.140-141) · root cause da intermitência reportada: função SQL atualizada pra contrato v2 mas triggers continuaram chamando com assinatura antiga. 24 tasks acumularam `webhook_sync_status='error'` entre 02-10/06. Migration recriou os 2 trigger functions com 3 args + lookup de `parent_external_id` pra replies + recovery automático das 24 tasks afetadas
- ✅ **supabase/schema.sql canônico** (v1.03.142) · substitui schema do protótipo MVP (60 linhas, RLS aberta) por snapshot completo do banco em produção (822 linhas: 10 tabelas, 45 constraints, 41 indexes, 11 functions, 6 triggers, 28 RLS policies, replica identity, publications). README + migrations/README atualizados com workflow de regeneração via 8 queries em pg_catalog. Tag git `schema-pre-cleanup` aponta pro commit pré-cleanup pra recuperar SQLs históricos individualmente
- ✅ **Modal mobile · Prazo · picker nativo + display dd/mm/aaaa** (v1.03.143-144) · input `type=date` invisível por cima de span formatado evita locale verboso "12 de jun. de 2026" estourando coluna · `font-size:16px` anti-zoom iOS. Best of both: picker nativo aberto no tap + display compacto
- ✅ **Anti-duplicação IA × SF · gate webhook_enabled no ingest-task** (v1.03.145-147) · clientes com integração SF bidirecional (VB/CTF) bloqueiam ingest IA. Servidor retorna 409 `cliente_blocks_ai_ingest` quando body tem `criado_por_ia=true` + cliente.webhook_enabled. `get-clientes` agora retorna `webhook_enabled` pra AppScript fazer gate local também. `docs/APPSCRIPT_GATE.md` traz script completo do Gemini Notes Ingestor com 2 gates novos: (a) skip se cliente identificado tem webhook_enabled; (b) skip se domínio externo não cadastrado (prospect/lead — não vira task)
- ✅ **Campo solucao_implementada · entrega vs pedido** (v1.03.148-149) · prep pra IA-summary (Bucket B). `descricao` continua sendo "pedido"; novo campo "Solução implementada" aparece no modal só de subetapa ≥ em_homologacao em diante (não polui tasks iniciais). Cowork/SF podem mandar opcionalmente via `ingest-task`. IA-summary futuro vai usar os 2 campos pra montar narrativa pedido→entrega sem inferir da thread de comments
- ✅ **Modal de task · redesign desktop · M.1-M.6** (v1.03.167-174 · Bucket V derivado) · ondas: M.1 header simplificado + subheader fixo (status pill colorida por macro + cliente/projeto/responsável/prioridade/prazo read-only + toggle visivel_cliente + indicador agregado de prontidão), M.2 tab strip de 6 abas (Triagem · Definição · Execução · Bloqueio cond · Reabertura cond · Admin) com auto-active + badges de pendência, M.3 banners contextuais (autosave erro · bloqueada · reabertura · entrega aprovada), M.4 footer ··· menu (arquivar/copiar/excluir com confirmação dupla), M.5 composer pill (textarea sem borda + botão circular send · Visível ao cliente em linha thin abaixo), M.6 polish (CopyIcon SVG removido · tokens --ok/--warn limpos · zero emoji). Mobile/validators/autosave/realtime intactos.
- ✅ **Bucket D · Onda 3.D · cliente abre task + borda em escopo** (v1.03.164) · cliente externo agora abre tasks pelo Portal · botão "+ Nova solicitação" no header · `PortalNewTaskForm` com 6 campos (título · projeto · tipo · urgência · descrição · valor esperado) · INSERT direto via supabase-js · RLS `tasks_cliente_insert` valida rigorosamente (próprio cliente, sem responsável, sem triagem, visível=true, criado_por_cliente=true, privada=false). Task cai pré-triagem com chip 🙋 cliente na aba Triagem do time (ao lado do TagIA). `isPreTriagem` estendido pra englobar IA OR cliente. Borda vermelha na seção Escopo (`tmodal-section.section-missing`) quando obrigatória e vazia. Bucket D · Grupo 3 completo.
- ✅ **Bucket D · Onda 3.C · aprovação Portal + timestamps de métrica** (v1.03.163) · 2 colunas `homologacao_em` + `aprovado_em` em tasks (triggers DB setam automaticamente: na 1ª entrada em `em_homologacao` e ao virar `concluido` respectivamente). RPC security-definer `app_aprovar_entrega(uuid)` valida role=cliente + cliente_id + subetapa válida + seta `aprovado_em`. Portal cliente ganhou botão "✓ Aprovo a entrega" em tasks `em_homologacao+` ainda não aprovadas + banner "✓ Aprovado em DD/MM" quando já foi. Dispara notif `cliente_respondeu` pro responsável. Métrica `aprovado_em - homologacao_em` fica em dado disponível pra C.10 publicar widget no Dashboard depois.
- ✅ **Bucket D · Onda 3.B · dependências entre tasks + borda vermelha em campos obrigatórios** (v1.03.162) · coluna `bloqueada_por_tasks uuid[]` em tasks · seção "Bloqueada por (pré-requisitos)" no modal com chips das tasks selecionadas + select pra adicionar (filtrado: mesma cliente · abertas · exclui self) · gate de conclusão se há pré-req aberta. Helper `missingFieldsForCurrentSubetapa` centraliza regras de campos obrigatórios · CSS `.inp.is-missing` pinta borda vermelha em campos pendentes em tempo real (Cliente, Projeto, Responsável, Prioridade, Prazo, Estimado, Realizado, Critério de aceite, Valor entregue, Motivo reabertura). Atualização instantânea via useMemo no modal.
- ✅ **Bucket D · Onda 3.A · 4 campos de qualidade + alertas mais agressivos** (v1.03.161) · novas colunas `criterio_aceite` (obrigatório de `escopo_definido+`), `valor_entregue` (obrigatório em `concluido`), `prioridade_solicitada_cliente` (enum `alta/media/baixa` · separado do P0-P3), `motivo_reabertura` (prompt obrigatório ao reabrir task concluída · 4 opções predefinidas). Validator estendido (3.1 + 3.5) + gate de reabertura (3.3). UI no modal: seção Descrição ganhou Critério de aceite · seção Entrega passou a englobar Solução implementada + Valor entregue · novo select Solicitada pelo cliente ao lado de Prioridade · seção Reabertura aparece só quando task `concluido` está sendo movida pra outra subetapa. **Alerta de erro melhorado**: autosave falhando emite toast (antes só log), fechar modal com autosave em erro fica BLOQUEADO até corrigir, header indicator vermelho cheio + bold + pulse em estado error.
- ✅ **Bucket D · Onda 2.E · gates pessoas (staff)** (v1.03.160) · modal de pessoa agora bloqueia salvar admin/interno sem `senioridade` (2.11), `skills.length >= 2` (2.10) e `capacidade_horas_semana > 0` (2.12). Labels ganharam asterisco vermelho + dica "(mínimo 2)" nas skills. Cliente externo passa sem essas checagens. Sem migration — gate puramente client-side. Felipe vai revisar pessoas existentes manualmente nessas próximas sessões.
- ✅ **Bucket D · Onda 2.D · drop tags zumbi** (v1.03.159) · coluna `tasks.tags text[]` removida (adoção zero em prod). Removido também: `Task.tags`, adapter, COL_TO_FIELD, BLANK do modal + payload, filtro `f.tag` do Backlog (state + URL param + sharedFilters), render de chips em Kanban/Backlog/Calendário, busca por tags nas 3 telas, coluna "Tags" no CSV de export. `tipo_trabalho` fica (decisão Felipe · futuro Portal cliente). Migration `2026-06-16_onda_2d_drop_tags.sql`.
- ✅ **Bucket D · Onda 2.C · prioridade vazia ("não revisada")** (v1.03.158) · `tasks.prioridade` agora aceita NULL (default `'P2'` removido). `Task.prioridade: Prioridade | ''` no front. PriChip renderiza chip cinza tracejado "revisar" quando vazio. `triageFailures` ganhou `'sem prioridade'` sempre obrigatório (independente de rank). Modal abre nova task com prioridade vazia + opção `— revisar` no select. Tasks existentes com `P2` ficam intactas.
- ✅ **Bucket D · Onda 2.B · tempo_real_horas gate + auto-sum timesheet** (v1.03.157) · avançar pra `em_homologacao→concluido` (exceto `bloqueado`) agora exige `tempo_real_horas > 0`. Fallback modo (d): se manual vazio MAS há `time_entries` somando > 0h, preenche silenciosamente com a soma. Validador `validateSubetapaAdvance` ganha opcionais `timeEntriesHours` e retorno `autoFillTempo`. Aplicado em modal persist + Kanban drop.
- ✅ **Bucket D · Onda 2.A · valor_esperado + gates de subetapa** (v1.03.156) · novo campo `valor_esperado text` na seção Descrição do modal (Solicitação + Valor Esperado · placeholder explicando impacto pro cliente). Gates implementados em `validateSubetapaAdvance` (task-utils): avançar pra `em_definicao+` exige `escopo[]` não vazio · pra `escopo_definido+` exige `esforco > 0`. Aplicado em modal persist + Kanban drop. Plano consolidado em `docs/gestao/DISCIPLINA_DADOS.md`.
- ✅ **Timesheet · editar registro** (v1.03.153) · ícone `edit` discreto à esquerda do × na tabela. Reutiliza `ManualEntryPopover` em modo edit (mesmo layout — Data · Início · Duração · Nota), com `Salvar` ao invés de `Lançar`. RLS já cobria (admin_all · interno self_update). Gate visual `canDel = admin OR entry.pessoaId === currentPessoa.id`.
- ✅ **V.3 · RLS audit · fixes críticos pré-launch Pão e Talho** (v1.03.152) · `docs/gestao/AUDIT_RLS.md` com matriz role×tabela×CRUD + 6 gaps identificados. Migration `2026-06-15_rls_audit_v3` aplicada: (a) `task_field_history` ganhou whitelist de `field` pro cliente (`subetapa`,`prazo`,`titulo`,`descricao`,`solucao_implementada`) — antes vazava `esforco`, `tempo_real_horas`, `pessoa`, `bloqueado_por`, `prioridade`, `complexidade`, `escopo`, `tipo_trabalho`; (b) `task_attachments` ganhou coluna `visivel_cliente` (default true) + policy filtra; (c) `notifications` consolidada — `staff_all` virou `admin_all` (interno deixa de ver notif de outro interno), policy `select_self` duplicada removida, cliente self habilitado (pré-req V.8). Pendente em V.4: mapear labels de subetapa pra rótulos amigáveis no modo cliente (timeline mostra `em_definicao` etc).
- ✅ **Capacidade · Sustentação alinha com Pessoa** (v1.03.151) · `computeWeeklyCapacityAnalysis` agora usa `effRemaining` no bucket de sustentação (era `effEsforco` bruto). Resolve inconsistência: pessoa descontava horas já realizadas, sustentação não — clientes com tasks abertas e muito `tempoRealHoras` declarado mostravam capacidade fantasma. Ganho imediato e cirúrgico (1 linha). Cálculo de "realizado-na-semana via time_entries" fica gated em Bucket T (adoção timesheet)

### Modal fase 2 + Analytics Briefing + Standup (jun/2026 · v1.03.175 → v1.03.202)

- ✅ **Modal desktop · fase 2 · subheader editável + polish** (v1.03.175-194) · iteração pós-M.6 com 10 ajustes (v1.03.175); tabs unificadas + composer herdado (v1.03.176); altura fixa (v1.03.177); mapping explícito subetapa → aba default (v1.03.178); **subheader editável** — prioridade vira `<select>` com pill colorida `data-prio`, prazo vira `input[type=date]` invisível sobre span `dd/mm/aaaa`, nova ordem status→prio→prazo→cliente-projeto→responsável (v1.03.179); prio compacta + prazo abre picker no click (v1.03.180); banner de erro simplificado + quebra de URL longa em comment (v1.03.191); `tipo_trabalho` na aba Triagem + "Homologado em" na Execução + seção Admin sempre renderiza (v1.03.192); motivo de bloqueio persiste como comment mesmo sem transição de subetapa (v1.03.194)
- ✅ **Modal mobile · tela única + campos dinâmicos por subetapa** (v1.03.181-187) · sem sub-tabs, scroll vertical único, footer fixo (Fechar/Salvar) · header: título + prio pill · campos condicionais por subetapa (escopo em `em_definicao+`, critério de aceite em `escopo_definido+`, solução implementada em `em_homologacao+`, valor entregue em `concluido`, motivo bloqueio quando `bloqueado`, motivo reabertura quando `wasConcluido`) · composer single line + placeholder curto (v1.03.184); toast mobile vai pra base (v1.03.183); pill "minhas" no Backlog mobile não desloca layout (v1.03.185); composer pill polish: texto vertical-center + bordas menos arredondadas (v1.03.186-187)
- ✅ **Dashboard · capacidade no lugar de saúde** (v1.03.188-189) · cards "Saúde por projeto/pessoa" substituídos por "Capacidade semanal · sustentação" e "Capacidade do time" (mesmos layouts do Briefing). Entregas agora mostra count de tasks (era horas). Polish de titles, capacidades e chart (v1.03.189)
- ✅ **C.10 (parcial) · heurísticas publicadas no Briefing** (v1.03.190-193) · 5 cards analíticos: C.5 Churn risk · C.3 Skill mismatch · C.4 Senioridade malalocada · C.7 Bottlenecks · C.8 SLA breach (v1.03.190). 15 cards H (computeHeuristicAlerts) + 18 cards N novos em `analytics.ts` (N.1 reaberturas crônicas · N.2 aging backlog · N.3 mix-of-work · N.4 gap estimativa/realizado · N.5 velocidade individual · N.6 concentração throughput · N.7 bloqueios recorrentes · N.8 tempo aprovação cliente · N.9 tasks privadas CEO · N.10 cobertura critério aceite · N.11 cobertura valor entregue · N.12 WIP excessivo · N.13 prazo vencido · N.14 sem responsável · N.15 sem projeto · N.16 sem update >7d · N.17 triagem atrasada · N.18 origem demanda). ~38 cards colapsáveis uniformes no Briefing (v1.03.193). **Pendente**: versão Dashboard + filtro/refino UX ao vivo
- ✅ **T.1 · botão de cronômetro no subheader do modal** (v1.03.195) · ícone timer no subheader abre task picker do cronômetro diretamente da task aberta. Primeira entrega do Bucket T
- ✅ **Modal · stop com nota + confirmar exclusão de time entry** (v1.03.196) · parar cronômetro abre popover pra adicionar nota antes de confirmar; exclusão de time entry no modal pede confirmação (antes era imediata)
- ✅ **Timesheet · confirmar exclusão** (v1.03.197) · botão × na tabela da página Timesheet também pede confirmação (espelho do comportamento do modal)
- ✅ **Standup diário · tabela + edge functions + StandupCard** (v1.03.198-202) · **backend**: tabela `standups` (data UNIQUE, conteudo_md, texto_whatsapp, resumo, trigger `atualizado_em`), RLS staff_read/service_write, edge functions `post-standup` (UPSERT idempotente) e `get-standups` (paginado ou por data exata), auth via `x-api-key`. **Frontend**: `StandupCard` como primeiro card do Briefing — markdown via `marked.parse()` com CSS `.standup-md` (h1 15px/h2 14px/h3 13px/spacing 6px), date picker pra navegar dias, botão copy (preferência `texto_whatsapp`, fallback `conteudo_md`), "recente" pill quando navegando histórico, nav [← hoje →] + tooltip "Copiado!", hora do last update no header. Mobile: data por extenso abaixo do título, botões alinhados à direita. **Docs**: prompt padronizado + README pra rotina diária agendada, preparado pra HTTP trigger via MCP

### Onda persistência + realtime hardening (jul/2026 · v1.03.203 → v1.03.212)

- ✅ **Onboarding · aba Conduta** (v1.03.203) · expectativas e responsabilidades do time · nova aba no modal Onboarding, ligada ao `public/docs/ONBOARDING.md` §Conduta
- ✅ **Mobile /resumo · standup card colapsável + remove card Alertas** (v1.03.204) · Standup vem colapsado por default no mobile pra economizar espaço; card antigo "Alertas" removido do resumo (já vive nos cards H individuais do briefing desktop)
- ✅ **Monorepo · MCP + Apps Script + docs integrations** (jul/2026, sem bump) · trazido do repo separado. `mcp/` (Cloudflare Worker que expõe `mcp__tasks360__*`), `apps-script/Code.gs` (Gemini ingestor), `docs/integrations/` (README/ROADMAP/MIGRATION). Deploy targets independentes (`src/`→Vercel, `mcp/`→Cloudflare via `wrangler deploy`, `apps-script/`→cópia manual). 3 arquivos com secrets em plain text sanitizados antes de commit. CLAUDE.md atualizado com política CLI (Supabase/Vercel/Netlify/gh disponíveis localmente).
- ✅ **MCP get-tasks · +5 colunas + limit 1000** (jul/2026) · adiciona `escopo`, `valor_esperado`, `solucao_implementada`, `valor_entregue`, `tempo_real_horas` ao SELECT + response da edge function `get-tasks`. Sobe `MAX_LIMIT` de 200 → 1000 pra análises históricas cobrindo tabela inteira (~700 tasks acumuladas). Zod schema do MCP atualizado.
- ✅ **tsconfig excludes mcp/ + apps-script/** (jul/2026) · Vercel typecheck do Next quebrava por importar `agents/mcp` do worker (deps não instaladas no root). Exclui as duas pastas do include do Next; cada projeto usa seu próprio tsconfig quando builda.
- ✅ **Kanban · hidratação lazy antes de validar gate** (v1.03.206) · TASK_LIGHT_COLS pula `criterio_aceite/valor_entregue/solucao_implementada` no boot, então o `validateSubetapaAdvance` marcava "critério faltando" mesmo com valor preenchido no banco. Handler agora faz 1 SELECT ad-hoc pra hidratar antes de validar o drop, e atualiza store via patchTask.
- ✅ **Auditoria de persistência + realtime hardening** (v1.03.207-212) · investigação sistemática dos bugs A (sync entre users) e B (Kanban F5 reverte). Mapeou 6 achados e corrigiu em 4 fases:
  - **v1.03.207-208**: (a) `payload.status` explícito no Kanban/Calendário/Foco quando cruza macro (defense-in-depth, trigger DB `sync_task_status_from_subetapa` já sincronizava mas mandar explícito elimina drift silencioso); (b) modal usa `updated` retornado do `.update().select()` pra reconciliar store com valores derivados por trigger (evita drift de `tempo_real_horas`/`status_em` até próximo boot); (c) **auto-reconnect com backoff exponencial** no realtime channel (1s→30s + jitter 20%) + **refetch on visibility change** (aba volta do background >60s → refreshAll silencioso) + escuta `time_entries` no realtime (nova migration `2026-07-29_realtime_time_entries.sql` publica + replica identity full) + listener de `task_comments` INSERTs em `useLastCommentByTask` (Foco "sem comentário" recalcula sem F5); (d) `<RealtimeIndicator>` no header (dot verde/âmbar/cinza pulsando conforme status do socket — antes era 100% silencioso).
  - **v1.03.209**: modal sincroniza `editing` ↔ `live` quando source muda externamente (Kanban drop, Foco, realtime de outro user). Antes o modal aberto capturava `editing.subetapa` no open; se user movesse no Kanban, `source` atualizava mas `editing` ficava stale; autosave podia disparar depois e sobrescrever tudo com valores antigos. Fix: novo useEffect que sincroniza `subetapa/status/subetapaEm/statusEm/andamentoEm/pessoaId/prazo/prioridade/bloqueadoPor` do live quando saveState = idle/saved (respeita dirty do user).
  - **v1.03.212 · CAUSA RAIZ do Bug B**: `patchTask` retorna `prev` derivado do updater `setState((cur) => new)`. Em React 18 dentro de contexto async (após `await`), o updater roda **diferido** e `prev` volta null — mas patchTask retorna síncrono. Fix v1.03.206 (lazy hydration) introduziu o `await` que quebrou o timing. Handler tinha `if (!prev) return;` → nunca chegava no UPDATE server, banco não persistia, F5 revertia. Fix: guardar `prev = {...t}` antes de patchTask (não depender do return em fluxos async). Aplicado em Kanban + Calendário. Comentário no `data-store.tsx patchTask` alerta próximos callers.
- ✅ **Egress overage · realtime desligado** (jul/2026 · v1.03.213) · Supabase notificou 14.61 GB de 5.5 GB free tier. Causa: `replica identity full` em 7 tabelas mandava row inteira no WAL a cada UPDATE. Decisão: desligar realtime completamente (CRUD por HTTP continua funcionando; sync entre users vira dependência de refresh manual — click no logo dispara `refreshAll`). Migration `2026-07-29_disable_realtime_reduce_egress.sql` dropa todas as tabelas da `publication supabase_realtime` + reset replica identity default. Frontend limpo: `data-store` sem setupChannel/scheduleReconnect/visibility/scheduleRefetch, `RealtimeIndicator` deletado, `notif-bell` sem channel, `useLastCommentByTask` sem listener, CSS `realtime-pulse` removido. Rollback documentado no comment da migration.

### Radar do CEO (ago/2026 · v1.03.214)

- ✅ **Radar do CEO · flag `tasks.radar` boolean** (v1.03.214) · CEO marca tasks importantes pra cobrar andamento. Migration `2026-08-10_task_radar_ceo.sql` adiciona coluna + índice parcial + trigger `enforce_radar_ceo_only` (BEFORE INSERT/UPDATE reverte se caller não tem `pessoas.is_ceo=true`, defesa em profundidade além da UI). **Frontend**: toggle `<Icon target>` âmbar no subheader do modal (só CEO enxerga); `RadarBadge` primitive discreto nos cards de Kanban/Backlog/Foco/Triagem/Calendário/Task (ícone target 10px, canto do card); filtro "Somente no Radar do CEO" no menu More de Backlog + Kanban; pill "Radar CEO" no Foco (com count); seção dedicada **🎯 Radar do CEO** no Briefing logo depois do Standup (border âmbar, ordenada por atraso → prio → prazo, click abre modal). **Backend**: edge function `get-tasks` retorna campo `radar` + aceita filtro `?radar=true`. Prompt do standup diário (`docs/standup/prompt.md`) atualizado: fetch `radar.json` extra + seção **Radar do CEO** no topo do conteudo_md e texto_whatsapp (renderiza só se houver ≥1 task).

- ✅ **Radar · ajustes** (v1.03.215) · toggle reconcilia a store com a row do banco (`.select().single()`), badge na tabela do Backlog, filtro em Calendário (Dashboard desabilitado), ordem dos filtros padronizada
- ✅ **CI verde** (sem bump) · smoke e2e do login usa `.first()` (marca aparece 2x no DOM: aside + mobile)

### Portal cliente · reformulação (out/2026 · v1.03.216 → v1.03.238)

Sprint do Bucket V com o Pão e Talho/Bodytech como referência. O portal deixou de ser uma vitrine de gráficos e virou a ferramenta de trabalho do cliente.

- ✅ **Tela** · barra no topo com a cor do cliente (nome + toggle Kanban/Lista + busca igual ao Backlog + filtros projeto/prazo/prioridade multiselect + limpar); aviso "aguardando você" listando os itens (homologar entrega / responder pendência), só aparece se houver itens; 5 KPIs iguais aos do Backlog (~40% mais baixos); Kanban 5 colunas (Backlog · Em desenvolvimento · Em homologação · Bloqueado · Concluído só mês anterior+atual) com card título / projeto·subetapa / responsável·prio·prazo DD/MM e marca de ação do cliente; Lista no padrão do Backlog com a mesma ordenação por cabeçalho, sem concluídas. Gráficos e as 4 listas antigas removidos
- ✅ **Modal da task (mockup aprovado)** · pills projeto·subetapa·responsável·prio·prazo, barra de etapas, faixa de ação conforme o caso, solicitação (descrição + valor esperado) e "o que foi entregue" (`solucao_implementada`), conversa com respostas encadeadas estilo WhatsApp e botão Responder, campo compacto com envio dentro. Renderizado via `createPortal` (fade-up quebrava o `position: fixed`)
- ✅ **Ações do cliente (RPCs security definer)** · `app_aprovar_entrega` (em_homologacao → pronto_producao), `app_pedir_ajuste` (→ em_revisao, texto obrigatório), `app_responder_pendencia` (registra e avisa; **não** muda etapa, time decide desbloquear · `pendencia_respondida_em`), `app_pedir_prioridade` (Alta/Urgente, motivo obrigatório, data opcional, 1 pedido por vez · `prioridade_pedida` separado da prioridade inicial). Comentários ganham `kind`. Admin simulando vê ações desabilitadas
- ✅ **Lado do time** · bloqueio "aguardando cliente" vira "Pergunta para o cliente" visível no portal; banner de pedido de prioridade no modal interno (escolhe P0–P3 + resposta obrigatória); etiqueta "Pedido de prioridade" nos cards; seção na Triagem + contador; recusa de solicitação do cliente com motivos próprios + mensagem obrigatória; rótulo "solicitação do cliente" na triagem
- ✅ **Nova solicitação** · modal no padrão do modal da task, projeto/tipo/prioridade numa linha, botão "+ Solicitação" no header (cliente) substitui o "+ Tarefa"; tipos de trabalho unificados com o modal interno (`TIPOS_TRABALHO`: Correção de erro · Melhoria · Dúvida ou análise · Manutenção · Administrativo); prioridade com "urgente"
- ✅ **Notificações pro cliente** · triggers no banco avisam todos os usuários do cliente: time escreveu, pergunta pendente, pedido de prioridade respondido, entrega pra homologar, tarefa concluída, solicitação aceita/recusada (com motivo). Clique abre o modal do portal. Time recebe 4 avisos novos (aprovou, pediu ajuste, respondeu pendência, pediu prioridade)
- ✅ **Identidade** · com cliente logado, ícone do app, botão "+ Solicitação" e avatar na cor do cliente; timer escondido
- ✅ **Responsável visível pro cliente** · RLS só deixa o cliente ler o próprio registro em `pessoas`; RPC `app_portal_responsaveis` devolve só id + nome
- ✅ **Ajuda do cliente** · carregamento infinito corrigido (middleware redirecionava `/docs/HOWTO_CLIENTE.md` pra `/portal`); guia reescrito do zero na voz da Kliente 360 (seções em pergunta, inclui visão qualitativa); título "Como usar o tasks 360"
- ✅ **Visão qualitativa (IA)** · seção verde suave, recolhível (sempre abre fechada), com "Riscos no backlog atual" (rotina diária 08:00, trigger `trig_01QNLubDx8wX8BbrJSMqX7ic`) e "Entregas de valor no mês anterior" (dia 1 às 08:00, `trig_01NqS1drT2hBRF6tHc6jQmgd`). Tabela `portal_insights`, edge `post-portal-insight`, `get-tasks`/`get-task-comments` com `?portal=true` (nunca privadas nem internas). Roteiro em `docs/portal-insights/prompt.md`: riscos pesam valor pro negócio, leem todos os comentários e cruzam dependências; entregas agrupam por efeito no negócio. Publica sem revisão. HTML escapado antes do markdown
- ⚠️ **Pendência operacional** · as duas rotinas novas foram criadas com conectores (Gmail/Drive/Calendar/Docs) anexados automaticamente e a API não removeu; remover no painel de routines do claude.ai/code
- ⚠️ **Higiene de dados** · bloqueios antigos "aguardando cliente" sem pergunta registrada aparecem no texto de riscos como "pendência não registrada" (Bodytech, TotalPass, VB): registrar a pergunta ou desbloquear

### Login, portal mobile e telemetria (out/2026 · v1.03.239 → v1.03.247)

- ✅ **Login do cliente** · link do e-mail entra direto em qualquer aparelho (`/auth/confirm` com token_hash), código de 6 dígitos como alternativa, e-mails em PT via Resend, tela "Confira seu e-mail" redesenhada com reenvio e erros traduzidos. Sessão longa; arquivar ou revogar o cliente corta o acesso
- ✅ **Portal mobile** · busca + filtros (status, projeto, prioridade, prazo) com ordenação por linha + X de limpar, no padrão do Backlog mobile; sem KPIs; banner "aguardando você" mostra só o título como link; modal da task em tela cheia com abas Conversa (padrão, abre na mensagem mais recente) e Detalhes, pill "Pedir prioridade" junto das pills do topo, ações empilhadas; sheet de filtros via portal (ancorado na tela); botão + abre nova solicitação
- ✅ **Portal · ajustes finos** · ordem padrão em todas as visões: ação do cliente → etapa (bloqueadas, depois a mais perto da entrega; concluídas no fim) → prioridade → prazo. Kanban desktop mantém o card compacto e ganha a borda amarela + rodapé de ação do mobile. Pedido de prioridade: campo "Novo prazo" (opcional), sem a frase do rodapé
- ✅ **Portal · rodada de ajustes do cliente (v1.03.248-262)**
  - **Nova solicitação** · todos os campos obrigatórios (asterisco vermelho + legenda), exceto prioridade, que é opcional e começa em "Escolher"; prioridade inicial sem escolha mostra a definida pelo time
  - **FAB "+"** redondo na cor do cliente, desktop e mobile, alinhado à borda dos cards do Kanban; **é o caminho definitivo** · o "+ Solicitação" do header saiu para o cliente (time mantém "+ Tarefa")
  - **Pedido de prioridade com resultado** · `prioridade_pedido_resultado` (aceito/mantido) + `_respondido_em`; trigger fecha como aceito quando o time sobe a prioridade direto no campo; aviso `portal_prioridade_aceita`; faixa verde/cinza no modal do cliente; diálogo com "Novo prazo". Lado do time: banner simplificado (pedido por · nova prioridade · novo prazo · o que mudou) com **Aceitar** (aplica prioridade e prazo) e **Recusar** (motivo obrigatório); não corta mais no modal
  - **Recusa no sino** · motivo completo (preview até 1000 caracteres), clique não tenta abrir task arquivada
  - **Ordem padrão** (lista desktop e mobile) · ação do cliente → subetapa ascendente → prioridade → prazo
  - **Sugestão da IA só aparece para o cliente depois da triagem** · RLS de tasks e comentários, avisos, portal e `get-tasks?portal=true`
  - **Sino** · busca leve a cada 45s, ao voltar para a aba e ao abrir (realtime segue desligado); aviso `cliente_nova_solicitacao` para admins e PMs quando o cliente abre solicitação
  - **Acesso do cliente** · `pessoas.acesso_portal` completo/leitura; leitura não abre solicitação (policy `tasks_cliente_insert` + sem FAB). Cadastros: campo "Acesso no portal", tag **EXTERNO** no tom do "aguardando você", coluna Principal mostra o cliente do usuário externo
  - **E-mail único por pessoa** · índice `pessoas_email_unico` + mensagem clara (dois cadastros com o mesmo gmail mandavam a sessão para o cliente errado). Atenção: o Gmail ignora pontos, então `jessica.silva` e `jessicasilva` chegam na mesma caixa mas contam como e-mails diferentes
  - **Ajuda do cliente** atualizada · botão +, campos obrigatórios, acesso somente leitura, uso no celular, ordem padrão, resultado do pedido de prioridade, avisos novos
  - **Menu** · ícone na entrada Adoção
- ✅ **Evidências · imagens (v1.03.266)** · clipe + Ctrl+V na conversa do portal e do time (até 6 por vez), campo Prints na nova solicitação, galeria Evidências no modal do cliente e aba Anexos do time com etiquetas externo/conversa. `task_attachments.comment_id`; imagem segue a visibilidade da mensagem (trigger); anexos soltos nascem internos (os 288 antigos viraram internos); cliente envia só nas tasks da própria empresa (RLS tabela + storage). Só PNG/JPG/WebP, reduzidas no navegador para 1600px (~200–300 KB). Ainda sem imagem nas respostas "↳ responder" do time
- ✅ **Export CSV** · status pela subetapa, separado por ponto e vírgula, esforço com vírgula decimal (v1.03.265)
- ✅ **Manual do cliente** reescrito em linguagem simples e direta (v1.03.264)
- ✅ **CI** · job e2e em `ubuntu-24.04` (Playwright 1.60 não suporta o ubuntu-26.04 do `ubuntu-latest`); voltar quando o Playwright suportar
- ✅ **Correções de feedback da Jéssica (v1.03.273-274)** · gravações soltas do Supabase que nunca executavam (`void sb...insert()`): histórico do aceite de prioridade, Kanban, Calendário, captura rápida, reset da pendência · helper `emSegundoPlano()`. Aviso de comentário do cliente via trigger `trg_notif_comentario_cliente`. Prioridade inicial fixa em `tasks.prioridade_inicial` (vale a partir de agora; tasks antigas ficam como estão, decisão do Felipe)
- ✅ **Portal · visual e uso real (v1.03.267-272, 275-276)** · pedidos vindos do uso da Jéssica Silva (cliente Pão e Talho) e da Jessica do time
  - Seção **Atrasadas** em vermelho (recolhível, some sem itens) no lugar dos 5 KPIs, que repetiam os contadores das colunas e pareciam títulos delas
  - Acabamento sem pills e contornos fortes: seções e faixas com borda neutra + filete colorido à esquerda, cantos de 6px; linhas com título-link e situação em texto à direita ("homologação pendente há 13d", "atrasada há 7d"); etiquetas do modal no padrão da prioridade; pergunta da pendência como citação; "Responder" abaixo do campo; valor esperado alinhado
  - Nova solicitação: "Descrição" no lugar de "O que você precisa?", título do modal acompanha o digitado, sem "opcional", dica de colar print na linha do rótulo; dica de ⌘V/Ctrl+V nos campos de mensagem (portal e time)
  - Celular: sem as seções aguardando você e atrasadas (filtros cobrem); visão qualitativa mantida
  - Modal da tarefa rola por inteiro em telas baixas (corpo com 440px mínimos, colunas com rolagem própria, barra discreta) e abre sempre no topo; banner de prioridade do modal interno limitado a ~40% da tela
  - **Primeiro acesso do cliente** caía em `/foco` vazio até o F5 (pessoa ainda não vinculada ao login): o middleware vincula pelo RPC `app_link_current_user_to_pessoa` e o `ClienteGuard` no app leva ao portal
  - Manual do cliente revisado: prints no celular, Evidências, novas linhas das seções, atrasadas
- ✅ **Histórico de concluídas (v1.03.279-281)** · "Todas as concluídas" no menu "…" de Kanban, Backlog e Calendário: busca só as concluídas fora da janela de 60 dias (~384) e junta às carregadas; desligar tira da memória sem ir ao banco; Backlog acompanha (status Concluído); aviso "Carregando concluídas antigas…". Kanban passa a desenhar 40 cards por coluna + "Mostrar mais". Fora do Dashboard e do Timesheet de propósito
- ✅ **Dashboard · Velocidade da operação com filtros (v1.03.281)** · os 4 cards seguem cliente, projeto, responsável e origem (IA/humano); prazo fica de fora; marca "com filtros" no título. Metas continuam as do time todo
- ✅ **MCP · OAuth Google + escrita (nov/2026)** · login OAuth via Google Workspace, só contas kliente360.com (`@cloudflare/workers-oauth-provider`, KV `OAUTH_KV`; `MCP_AUTH_TOKEN` fica como legado). Tools novas: `update_task` (qualquer task pelo id: subetapa/status, bloqueado_por, valor entregue, solução, horas; histórico com `actor_source='mcp'` e autor do OAuth) e `add_task_comment` (interno por padrão, `visivel_cliente=true` mostra ao cliente e avisa). Edges `update-task` e `add-task-comment` (x-api-key). Teste de ponta a ponta pendente após reconectar o MCP
- ✅ **MCP · horas, acesso e tools de leitura (13/11/2026, v1.03.315–316)** · `log_horas` (lançamento manual, idempotente, só admin lança para outros) e `get_horas` (totais por pessoa e cliente); acesso do app nas edges (`_shared/acesso.ts`: privada só CEO e responsável, e-mail sem cadastro não escreve; sem header = automação vê tudo); `update_task` com título, prioridade, prazo, responsável, esforço e regras de etapa (mensagem, justificativa, motivo, reabertura viram comentário); `get_task`, `get_atividade`, busca `q` e filtro por nome de cliente no `get_tasks`; `tempo_real_horas` saiu do MCP; `MCP_AUTH_TOKEN` apagado
- ⚠️ **Incidente 21/10** · o backfill de `prioridade_inicial` alterou 206 tasks do Salesforce (VB, CTF, Bodytech) e o trigger `webhook_task_update` disparou 206 `task.updated` redundantes (dados iguais aos do Salesforce). Regra: update em massa em `tasks` exclui tasks Salesforce com webhook ligado, ou desliga o trigger com aprovação
- ✅ **Telemetria própria** · `usage_events` (autoria carimbada no banco, insert por qualquer logado, leitura só admin), rollup `usage_daily` + retenção de 90 dias (cron 03:30). Captura automática de sessão, troca de tela e cliques; eventos de negócio para abrir/criar/atualizar task (com campos e origem), comentários (externo, interno, resposta, do cliente), cronômetro do modal vs do topo, lançamento de horas, bulk do Backlog, busca, export, manual, notificações, triagem e ações do portal
- ✅ **Tela Adoção** (`/adocao`, admin, menu do perfil) · RPCs `app_adocao` e `app_adocao_detalhes`: funcionalidades usadas e nunca usadas no período, telas, pessoas (inclusive convidadas sem uso), origem das ações, comentários, campos editados, abas do modal e cliques mais frequentes
- ✅ **Revisão de campos da tarefa (v1.03.283-284)** · Área técnica (7 opções, escolha única) no lugar do escopo e da complexidade; sem critério de aceite e valor entregue; Inter servida pelo próprio app (build não depende do Google Fonts)
- ✅ **Modal novo da tarefa · beta (v1.03.285-296)** · chave "Modal novo (beta)" no menu do perfil, qualquer pessoa do time liga por navegador. Etiquetas editáveis no topo, linha do tempo de 5 etapas, faixas de ação, passos de avançar e voltar (Iniciar desenvolvimento · homologação ou bloqueio com mensagem obrigatória · Pronto para produção ou Pedir ajustes · Concluir · Reabrir com motivo; volta ao Backlog na última subetapa e desbloqueio volta para onde estava), conversa estilo portal (mais recente embaixo, citação ao responder), "Lembrar o cliente" na homologação (só sino do portal, 1 por dia, sem webhook · RPC `app_lembrar_homologacao`). Celular fechado: Detalhes como aba padrão, linha do tempo compacta, sem cronômetro, área segura do iPhone
- ✅ **Horas (v1.03.287-292)** · campo "tempo realizado" manual removido: homologar e concluir exigem horas lançadas (cronômetro ou lançamento). Nota obrigatória (mín. 5 caracteres) ao parar o cronômetro e ao lançar. Lançamento unificado no topo, Timesheet e modal: data + duração em h e min, atalhos que somam (+15m…+4h), Zerar, sem hora de início. Estimado trava na primeira entrada em desenvolvimento, mesmo se voltar ao Backlog (`trg_esforco_travado`)
- ✅ **Nova tarefa pelo FAB "+"** no desktop, igual ao portal; "+ Tarefa" do topo saiu (v1.03.286)
- ✅ **Modo escuro revisado (v1.03.290)** · verde de destaque calmo (#4CC27F) separado do verde de ação (#1F7F48, branco 5:1); campos sem fundo branco fixo
- ✅ **Arquivar pessoa (v1.03.297)** · `pessoas.arquivado_em`: some de listas, seletores e análises, mantém o nome no histórico, revoga o acesso; notificações ignoram arquivados. Elder arquivado
- ✅ **Segunda leitura da Adoção (11/11, 26 dias)** · Kanban concentra 52% dos eventos e 73% das aberturas de tarefa; mudança de etapa é feita no modal (852 alterações vs 29 por arrastar); cronômetro quase sem uso (39 inícios, 1 pessoa); IA criou 973 tarefas desde maio e só 37 foram aceitas (2 de 726 desde julho); Briefing só usado para "Copiar standup"; Foco é porta de entrada e o clique seguinte é Kanban/Backlog; Calendário sem uso (só 45% das tarefas abertas têm prazo). Celular declarado fechado: melhorias seguem só no desktop

---

## 🎯 Roadmap ativo

> 3 buckets temáticos. Cada item tem tipo (sem IA / com IA / heurística), esforço estimado e impacto previsto. Ordem dentro de cada bucket é sugestão de prioridade, não obrigação.

### Bucket A · UX e Melhorias Gerais (sem IA)

Comportamento, performance UX, novos componentes, polimento visual. **Não invoca LLM.**

| # | Item | Esforço | Impacto |
|---|---|---|---|
| ~~A.1~~ | ~~**Aplicar novo design system**~~ | ✅ Entregue em v1.03 (ver ciclo redesign DS acima) |
| ~~A.2~~ | ~~**Filtros padronizados + Calendário redesign**~~ | ✅ Entregue em v1.03 |
| ~~A.3~~ | ~~**Push notifications**~~ | ❌ Descontinuado |
| ~~A.4~~ | ~~**Triagem obrigatória pra IA**~~ | ✅ Entregue v1.03.043-059 (ver ciclo redesign DS acima) |
| ~~A.5~~ | ~~**Saved views / filtros nomeados**~~ | ❌ Descontinuado |
| ~~A.6~~ | ~~**Sticky thead Backlog**~~ | ❌ Descontinuado |
| A.7 | **PDF Resumo Executivo** · consolidar Briefing+Dashboard em documento navegável | 1-2 semanas | Médio — reuniões offline |
| A.8 | **Workspaces · 3 pilares** (Salesforce · Dados · IA) · switcher topo + `workspace_id` em tabelas core + RLS por workspace | ⚠️ M-L · precisa spec própria | Estratégico — separação completa de ambientes |
| ~~A.9~~ | ~~**Timesheet · entrada manual + permissões**~~ | ✅ Entregue v1.03.118 — seletor de tarefa com dois modos (Iniciar cronômetro · Lançar horas), ManualEntryPopover com Data/Início/Duração/Nota, preview em tempo real do término, bloqueio de entradas que cruzam meia-noite |
| ~~A.10~~ | ~~**Cadastros · tabelas com colunas plenas**~~ | ✅ Entregue v1.03.022 + polish v1.03.023 (ver ciclo redesign DS acima) |
| ~~A.11~~ | ~~**Briefing × Dashboard · clarear papel**~~ | ✅ Entregue v1.03.041-042. Velocidade da operação migrou do Briefing pro Dashboard; Briefing fica editorial (alertas + clientes em atenção + conquistas); Dashboard concentra números (Velocidade + Entregas + Calendário + Carga). Card W-0 substituiu Lead time; meta throughput atualizada pra 25/sem; Ciclo e % no prazo ganharam delta vs 30d anteriores. |
| ~~A.12~~ | ~~**Dashboard × Portal cliente · padrão técnico**~~ | ✅ Entregue jun/2026 — Dashboard e Portal auditados: tokens DS compartilhados, estrutura de cards alinhada, hierarquia convergida. Cada tela manteve identidade visual própria (Portal com header `--bg-portal`, Dashboard surface normal) mas dentro do mesmo sistema. |
| ~~A.13~~ | ~~**Triagem · redesign UX-first**~~ | ✅ Entregue v1.03.043-059. Inline edit dos 5 campos + Aceitar/Rejeitar + RejectPopover + counter no header. "Cliente respondeu" continua coberto pelo NotifBell (separado por design). |
| A.14 (parcial) | **Card de task unificado** · 🟡 **só camada técnica entregue, sem mudança visual perceptível.** v1.03.032-038 dedupou JSX repetido em primitivas (`PriChip`/`TaskAvatar`/`PrazoLabel`/`TagIA`) e criou wrapper `<TaskCard>` com variantes `sm/md/lg/checkable/selected`. Mas as telas mantiveram seus markups específicos (Foco desktop = FocoCard próprio, Backlog desktop = `<table>`, Kanban = .kcard, Triagem = card-com-chips, Calendário = .kcard). Resultado: código mais limpo, **UI essencialmente idêntica ao que era antes**. | (já feito, parcial) | Médio (técnico, invisível ao usuário) |
| ~~A.17~~ | ~~**Card de task unificado · VISUAL**~~ | ✅ Entregue jun/2026 — cada aba revisada separadamente (Foco · Backlog · Kanban · Triagem · Calendário). Decisão deliberada: cards específicos por contexto (tabela no Backlog, kcard no Kanban, card-inline na Triagem, row no Foco) — unificação forçada sacrificaria densidade/UX de cada tela. A.14 (técnico) + A.17 (visual) encerrados juntos. |
| ~~A.18~~ | ~~**Meu foco · redesign UX-first**~~ | ✅ Entregue v1.03.075-077 (ver Marcos concluídos acima) |
| ~~A.15~~ | ~~**Mobile · modal de task**~~ | ✅ Entregue v1.03.104-115 (ver sessão mobile modal acima). Modal full-screen mobile com 2 tabs, grid 2-col, prazo dd/mm/aaaa, Privada para CEO, header limpo. |
| ~~A.16~~ | ~~**Revisar bulk actions**~~ | ✅ Entregue v1.03.123-127 — `BulkSelect` no padrão `.fselect`, ordem cliente→projeto→resp→prazo→prio→previsto→realizado, ícones hourglass/timer, clear automático em save/archive/delete/modal. Pendente: levar pro Kanban + atalhos de teclado (ESC/Cmd+A) — escopo separado se virar dor real |
| ~~A.19~~ | ~~**Cadastros · 3 abas + modais**~~ | ✅ Entregue. Desktop: modais CRUD completos desde v1.03.002. Mobile: listas row-click + modais simplificados (nome/cor/cliente/papel) em `a830a5e`. |

### Bucket V · Visão cliente (pre-launch hardening)

**Objetivo macro:** abrir o produto pro **primeiro cliente em definitivo** com identidade, segurança e UX dignas. Hoje o Portal cliente existe e funciona pra clientes externos da Kliente 360, mas várias áreas precisam de polish/auditoria antes de soltar pra cliente "real" (não-interno).

Diferente dos buckets A/B/C que são features incrementais, V é **um lote coeso** — escopo é "tudo que um cliente novo encosta". Vale executar como um sprint focado de 1-2 semanas com Felipe validando cada item.

| # | Item | Esforço | Impacto |
|---|---|---|---|
| ~~V.1~~ | ✅ **Entregue out/2026** (v1.03.216-238) · ver marco "Portal cliente · reformulação". ~~**Portal cliente · revisão completa de UX** · auditar storytelling (header verde + KPIs + ritmo de entregas + distribuição + lead time + lista), decidir o que fica/sai pra cliente externo (vs admin trocando contexto). Portal mobile: avaliar port fiel (hoje só esconde storytelling).~~ | 3-5 dias | Alto — é a vitrine do produto pro cliente |
| ~~V.2~~ | ✅ **Entregue out/2026** · KPIs = os 5 do Backlog, gráficos trocados pelo Kanban + visão qualitativa (IA). ~~**Indicadores e gráficos do Portal · revisão analítica** · KPIs atuais (Entregues mês · Em execução · Aguardando você · Próxima entrega) e gráficos (Ritmo 6 meses · Distribuição por projeto · Lead time + total concluídas) — auditar se métricas batem com o que o cliente quer ver, se valores casam com a realidade, se faltam ângulos (ex: NPS interno do cliente · histórico de comments · SLA cumprido). Definir versão "1.0 cliente real".~~ | 3-5 dias | Alto — informação útil é o que ancora valor percebido |
| V.3 | **RLS audit · segurança end-to-end** · revisar todas as policies `pessoas`, `tasks`, `task_comments`, `clientes`, `projetos` pra garantir que cliente externo NUNCA vê dado fora do escopo dele. Casos a cobrir: cliente vê tasks de outro cliente · cliente vê comments internos (visivel_cliente=false) · cliente vê pessoas internas · cliente vê custos/horas internas. Documentar matriz role × tabela × CRUD. | 3-5 dias | Crítico — vazamento de dado entre clientes é gameover |
| ~~V.4~~ | ✅ **Entregue out/2026** · modal do portal redesenhado + ações do cliente. ~~**Modal de task · review pra cliente externo** · cliente externo vê o mesmo modal do time interno hoje? Auditar campos visíveis: prazo/responsável/status/tags/checklist/tempo/anexos/histórico. Decidir o que esconder (custo/esforço/comments internos/historico de mudança de subetapa interna). Versão "modo cliente" do modal.~~ | 3-5 dias | Alto — modal é onde cliente passa tempo |
| ~~V.5~~ | ✅ **Entregue out/2026** (v1.03.239-240) · link entra direto em qualquer aparelho, código de 6 dígitos, e-mails em PT via Resend, reenviar, erros traduzidos, sessão longa. ~~**Forma de login · revisão UX** · hoje magic-link OTP por email + check em `pessoas.invited_at`. Avaliar: experiência do cliente recebendo o email · se o domínio do email vai pra spam · se a copy é clara · se tem fallback (botão "reenviar") · se a tela "verifica teu email ✉" tem CTA suficiente (ex: link mailto + suporte). Polir. Considerar adicionar "Lembrar de mim" / sessão mais longa pra cliente externo (hoje JWT 1h).~~ | 2-3 dias | Médio-alto — primeira impressão técnica |
| ~~V.6~~ | ❌ **Encerrado como está (out/2026)** · fica a cor do cliente na barra, ícone, botão e avatar; upload de logo descartado por decisão do Felipe. ~~**Identidade visual no Portal** · cada cliente já tem `corPortal` + `corPortalTexto` configuráveis (admin define em Cadastros). Auditar: como fica o portal com cor escura vs clara · se a logomarca/Mark aperture aparece bem nas duas variantes · se há contraste suficiente em alerts/KPIs em ambos os temas. Considerar permitir logo do cliente (upload) no header do portal.~~ | 2-3 dias | Médio — branding aumenta sensação de "feito pra mim" |
| ~~V.7~~ | ❌ **Encerrado como está (out/2026)** · fica a ajuda do cliente reescrita; tour inicial descartado por decisão do Felipe. ~~**Docs · Help + Onboarding pro cliente externo** · tour inicial específico pra cliente (não admin), com 3-4 telas: "este é seu portal · veja suas tasks · responda comentários · acompanhe entregas". Help modal com FAQ ("como reportar problema? quem é meu contato? como exportar?"). Hoje o onboarding existe mas é interno.~~ | 2-3 dias | Médio — reduz suporte recorrente |
| ~~V.8~~ | ✅ **Entregue out/2026** · 6 avisos no sino via triggers. Fora: e-mail digest. ~~**Notificações pro cliente externo** · cliente recebe notif quando: comment do time é marcado visivel_cliente=true, status muda pra "aguardando cliente", task é concluída. Hoje o sino do header funciona mas só pra usuários internos via realtime. Habilitar pro role=cliente (RLS já cobre? validar). Considerar email digest semanal opcional.~~ | 3-5 dias | Médio-alto — fecha o loop de comunicação |
| V.9 | **Auditoria de "modo cliente" end-to-end** · após V.1-V.8, fazer um walkthrough completo logado como `role=cliente`: navegar todas as telas acessíveis, tentar acessar URLs proibidas, validar permissões, validar copy, validar links quebrados, validar dark mode. Checklist final pré-launch. | 1-2 dias | Crítico — gate final |

**Pré-req:** mobile fechamento (A.15) ajuda mas não bloqueia — cliente externo provavelmente abre no desktop primeiro. Se mobile estiver decente, V atende.

**Quando atacar:** temos cliente real definido — **Pão e Talho** (jun/2026). Bucket V é o sprint atual.

### Bucket B · Features com IA

Tarefas que invocam LLM (Claude Haiku/Sonnet) pra produzir saída útil ao usuário. **Pré-req comum**: chave Anthropic em env do Supabase + Edge Function pattern + observabilidade de custo/uso.

| # | Item | Modelo · Custo | Esforço | Impacto |
|---|---|---|---|---|
| B.2 | **`ai-weekly-summary`** · resumo executivo da semana, cron sábado | Sonnet · ~R$0,10/exec semanal | 4-5 dias | ⭐⭐ Aba "Insights". Sócio lê portfólio em 5min. |
| B.3 | **Resumir thread de task** · botão "TL;DR" no modal | Sonnet · ~R$0,05/exec sob demanda | ~1 dia | Quick win — primeira IA low-risk/high-value visível ao usuário |
| B.4 | **Auto-triage com IA** · classifica tasks criadas por IA antes da Triagem | Haiku · ~R$0,02/exec | M (depende de A.3) | Combina com `ai-suggest`. Limpa fila da Triagem. |
| B.5 | **Aba Foco com IA leve** · resumo do dia + 3 tasks priorizadas | Haiku · ~R$0,02/exec por usuário/dia | M | Personalização real do Meu foco |
| B.6 | **`ai-chat` com tool use** · chat com backlog via ⌘K (busca + filtros + agregações) | Sonnet · custo variável | L (precisa cuidado com prompt injection) | Diferenciador real, mas adiar até B.2+B.3 validados em prod |
| B.7 | **`ai-risk-scanner`** · banner "🚨 N sinais hoje" no Dashboard (cron diário) — movido de C.1 | Sonnet · ~R$0,30/dia | ~1 semana | ⭐ Premium-perception alta |
| B.8 | **Cliente em fricção via NLP** · análise de comments públicos pra detectar tom — movido de C.6 | Sonnet · custo variável | M | Sinal precoce de churn, complementa C.5 |

### Bucket C · Heurísticas Analytics (puro SQL/agregação, sem LLM)

Detecção de padrões via dados locais. **Output é insight/score/alerta** consumido em Dashboard ou Briefing. Nenhum item invoca LLM.

#### ✅ Mecanismos implementados em `src/lib/analytics.ts` (v1.03.116–117)

Todas as funções puras abaixo estão prontas, testadas (64 testes) e disponíveis para consumo. Nenhuma ainda aparece na UI.

| Função | Heurística | O que computa |
|---|---|---|
| `computeCapacidade` | C.2 · Capacidade prevista | `semanas_estouro = backlog / throughput_4w`, byPessoa. Níveis: ok ≤4w · atencao ≤8w · critico >8w |
| `computeSkillMismatches` | C.3 · Skill mismatch | Tasks abertas onde `escopo` ∩ `pessoa.skills` = ∅ |
| `computeSenioridadeAlerts` | C.4 · Senioridade malalocada | `risco_qualidade` (alta+junior) · `desperdicio` (baixa+senior) |
| `computeChurnRisk` | C.5 · Churn risk | Score 0-100 por cliente externo: bloqueada >14d (+25) · sem entrega >30d (+30) · SLA breach >40% (+25) · em_definicao >21d (+20) |
| `computeBottlenecks` | C.7 · Bottleneck por sub-etapa | Dias mediana/p75/p90 em cada subetapa corrente |
| `computeSLABreach` | C.8 · SLA breach rate | % tasks concluídas fora do prazo, agrupado por cliente/projeto/pessoa |

#### 🔜 Pendente

| # | Item | Esforço | Impacto |
|---|---|---|---|
| C.10 🟡 | **Publicar heurísticas na UI** · **Parcialmente entregue** (v1.03.190-193): 5 cards analíticos C.3-C.8 + 15 cards H + 18 cards N publicados no Briefing como cards colapsáveis. **Pendente**: versão Dashboard com widgets refinados por heurística (capacidade/churn como highlights visuais, não só lista), filtro/busca nos cards, agrupamento por severidade, integração nos KPIs do Dashboard principal | ~1 semana | Alto — polir a visualização existente + levar ao Dashboard |
| C.11 | **Capacidade · realizado + previsto via timesheet** · evolução do `computeWeeklyCapacityAnalysis` pra somar horas realmente registradas em `time_entries` na semana (independente do prazo da task) + remaining das tasks abertas. Hoje só conta forward (effRemaining bucketed by prazo). Permite ver "carga real consumida vs prevista" alinhada à `capacidade_horas_semana`/`orcamento_horas`. **Gated em adoção do timesheet ≥ 60%** (medido em jun/2026: <10% · bloqueado). Atacar após Bucket T. | 3-5 dias (depois de adoção OK) | Alto — métrica honesta de carga |

### Bucket T · Adoção do Timesheet (pré-req do C.11)

Cobertura atual: **<10% das tasks concluídas têm time_entries** (medido jun/2026). Sem isso, qualquer cálculo de "realizado" em capacidade vira ficção. Pré-requisito do C.11. Atacar em ordem de impacto/custo:

| # | Item | Esforço | Impacto adoção |
|---|---|---|---|
| ~~T.1~~ | ~~**Auto-iniciar cronômetro ao abrir task no modal**~~ | ✅ Entregue v1.03.195 — botão timer no subheader abre task picker direto da task aberta |
| T.6 | **Trava no concluir** · task não conclui sem `tempoRealHoras > 0` (campo OU sum de time_entries). Hoje conclui em branco. Pode irritar mas é o gate mais forte. | 0.5d | ⭐⭐⭐ |
| T.4 | **Bulk-fill timesheet retroativo** · tela "lançar horas da semana passada" com grid pessoa × dia × task pra preenchimento rápido (1 sessão de 10 min/semana). | 2-3d | ⭐⭐⭐ retroativo |
| T.2 | **Card "Suas horas hoje" no header/Foco** · contador rolando · gamifica · vê na hora se esqueceu. | 1d | ⭐⭐ |
| T.3 | **Lembrete passivo no Foco** se pessoa logou < 4h até as 15h em dia útil · texto leve "Você ainda não registrou horas hoje. [Iniciar]". | 1d | ⭐⭐ |
| T.5 | **Email digest sexta** · "essa semana você registrou Xh de Y previstas. Faltou Z. [Lançar agora]". | 2d | ⭐ |

**Sequência sugerida**: T.1 + T.6 primeiro (2 semanas em prod). Re-medir cobertura. Se subir pra >40%, ataca T.4 + T.2. Se >60% após 1-2 meses, destrava C.11.

**Meta de cobertura**: > 60% das tasks concluídas com `time_entries` somando > 0.

---

## ❌ Descontinuados (não repropor sem novo input)

Tags · Tipo de trabalho · Dependências UI · Templates de projeto · WhatsApp digest · Slack integration · iCal feed · Triage inbox Linear-style · Importação CSV · File/Protocol/Share handlers · Multi-workspace externo · Faturamento NFe · API pública · Email digest semanal · Notif digest hourly · Sentry · PostHog (substituído por telemetria própria · `usage_events` + tela Adoção, out/2026) · Bottom tab bar mobile (substituída por carrossel MobileTabShell) · **B.1 `ai-suggest`** (sobrepõe B.4 auto-triage — descartado) · **C.9 Margem por hora vs ticket** (precisa custo/h da pessoa — dado não existe ainda) · **A.3 Push notifications** · **A.5 Saved views** · **A.6 Sticky thead Backlog**

---

## 📜 Promessas centrais

| Promessa | Status |
|---|---|
| Visibilidade gerencial (Dashboard + Briefing) | ✅ Entregue mai/2026 |
| Colaboração viva (realtime) | ✅ Ativo desde cutover jun/2026 · hardening completo em jul/2026 (auto-reconnect + visibility refetch + indicator + coverage `task_comments`/`time_entries`) |
| Portal cliente | ✅ Entregue jun/2026 |
| Time tracking (cronômetro) | ✅ Entregue jun/2026 |
| Stack homogêneo e enxuto | ✅ Auditado e limpo (v1.02.226–229) |
| Mobile admin experience | ✅ Entregue jun/2026 (v1.03.079-115) — carrossel + backlog + modal de task completo. |
| Diferenciação por IA | ❌ Zero em prod — atacar via Bucket B |
| Analytics avançado | ⚠️ H1–H15 + C.2/C.3/C.4/C.5/C.7/C.8 implementados em `analytics.ts` — falta publicar na UI (C.10) |

---

## 🎯 NEXT · ordem definida (nov/2026 · foco só no desktop)

**1 · Horas não lançadas** (urgente: homologar e concluir agora exigem horas lançadas e o cronômetro quase não é usado)
→ aviso para quem tem tarefa em andamento sem horas no dia; no modal, "Falta: horas lançadas" abre o Lançar direto. Substitui T.2, T.3 e T.6 (a trava já existe)

**2 · Entrada no lugar da Triagem + IA sem criar tarefas**
→ a IA para de criar tarefas a partir de e-mails (3,8% de aceite) e passa a gerar um resumo diário por cliente; a Triagem vira "Entrada" com as solicitações do portal e os pedidos de prioridade. Mexe no Apps Script. Torna B.4 (auto-triage) desnecessário

**3 · "Minha semana" no lugar do Foco** (precisa de mockup)
→ tela pessoal de leitura: horas lançadas na semana, tarefas paradas, o que está com o cliente, prazos dos próximos 7 dias, entregas recentes. O app passa a abrir no Kanban

**4 · Cortar Briefing e Calendário · "Visão geral" para admin**
→ Dashboard atual + Radar do CEO + clientes em atenção + tempo por etapa + "Copiar standup". Substitui C.10 e A.7

**5 · Modal novo para todo o time** ✅ 19/11/2026 (v1.03.325)
→ modal novo é o único; modal antigo e a opção "Modal novo (beta)" do menu removidos

**6 · Ajustes pequenos**
→ "Salvar" só para clientes com webhook (autosave cobre os demais); telemetria de filtro grava todos os campos a cada mudança, corrigir para gravar o que mudou

**MCP · validar as tools novas**
→ testar numa task de teste sem webhook: `update_task` (campos novos e regras de etapa), `add_task_comment`, `log_horas`, `get_task` e `get_atividade` (`get_horas` já validado em 13/11). Token legado `MCP_AUTH_TOKEN` desligado em 13/11

**Ingestor de notas do Gemini (Apps Script) · PAUSADO desde 01/12/2026**
→ a PMO achou as tarefas fracas; sofisticar a extração antes de voltar. A pausa é central: `ingest-task` ignora (200 "ignored") chamadas com external_id `cowork-…` sem `x-tasks360-user`. Os scripts seguem rodando nas contas e marcando os e-mails como processados. Reativar: `supabase secrets unset GEMINI_INGEST_PAUSADO`

**Pendências operacionais**
→ confirmar com quem cuida das orgs Salesforce do VB, da CTF e da Bodytech se alguma automação rodou com os 206 `task.updated` de 21/10
→ apagar os branches antigos `claude/project-setup-roadmap-UVT4T` e `claude/project-status-review-hHoby`
→ decidir a rotina de limpeza de anexos (cron com URL placeholder; corrigir apagaria evidências do cliente 30 dias após a entrega): desligar de vez ou corrigir com prazo maior

**Notificações do sistema (Web Push) · em produção desde v1.03.351 (21/12/2026) · setup feito e testado**
→ tudo que vai para o sino vira notificação do sistema (Chrome/Edge desktop, PWA desktop, Android; iPhone só com o app na tela de início), inclusive com o app aberto. Cada pessoa ativa no sino ("Ativar"), por aparelho; "desligar" no rodapé do sino
→ peças: `src/lib/web-push.ts` · `src/lib/notif-texto.ts` (texto compartilhado sino/SW) · `src/app/sw.ts` (push + clique abre a tarefa) · edge function `send-push` · migration `2026-12-21_web_push.sql` (push_subscriptions, RPCs, trigger pg_net, trava `push_enviado_em`)
→ **setup**: `./scripts/setup-web-push.sh mailto:…` (chaves VAPID + deploy) e rodar a migration no SQL Editor. Até lá o botão "Ativar" não aparece. Pausar: `supabase secrets set PUSH_PAUSADO=1`

**Entregas de dez/2026 (21/12 · v1.03.348 → v1.03.355)**
→ Prazo: mudar um prazo existente pede motivo (popover "Alterar prazo", vira comentário interno `[prazo] de → para: motivo`); sem prazo, "Definir prazo" grava só ao confirmar; no celular o popover é um cartão centralizado
→ Celular: raiz leva o time ao Backlog (não ao Meu foco) · modal da tarefa com gesto (direita fecha, esquerda abre a próxima da lista de origem) · resumo das notificações encaixado
→ Deploy: não empurrar o mesmo commit para `main` e para outra branch · o evento da branch chega depois, o ignoreCommand cancela e o build da `main` não roda

**Ideia registrada** (não iniciada): página `/perfil` + calendário de férias + aprovação via task. Escopo em `~/.claude/plans/nested-churning-octopus.md`

**Sugestões do time · tarefa #01861 "Melhorias no app" (triadas com o Felipe em 07/12/2026)**
→ Feitas em 07/12 (v1.03.342): comentário inteiro no Timesheet · Duplicar tarefa (menu ··· do modal) · histórico com título, cliente e projeto (e edição em massa do Backlog) · nota de horas vira comentário interno `[timesheet]` na conversa
→ **Próximo**:
  - Revisar o Briefing com foco nas pendências + botão para atualizar Briefing/standup (decidir junto com o item 4, que previa cortar o Briefing)
  - Seção de PMO integrada ao app: roadmap e status report por cliente
  - Espaço no portal do cliente para entregar análises, dashboards e afins (pedido da Bodytech)
→ **Médio prazo**:
  - Horas de sustentação por cliente: horas contratadas/mês no projeto, consumo do mês e alerta em 80% e 100%
  - Controle de férias/ausências, descontando da capacidade (liga com a ideia `/perfil` acima)
  - Documentação pelo app: retrospectiva mensal e anual para clientes (começar com relatório gerado por IA via `get_atividade`)

Fora do NEXT: A.8 Workspaces · Bucket B (IA; B.4 sai com o item 2) · C.11 (depende de adoção de horas ≥60%) · celular (fechado)

---

## Próximo passo imediato

1. **Aviso de horas não lançadas** (item 1 do NEXT).
2. **Decidir com o Felipe** a mudança da IA e da Triagem (item 2) e o mockup da Minha semana (item 3).
3. **Validar as tools do MCP**.
