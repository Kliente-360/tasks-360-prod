/**
 * Smoke tests — Onda 0 · 4.J
 *
 * Cobre os helpers puros portados de lib/helpers.js. Mesma lógica que o
 * tests/index.html do Alpine validava (regra de carga / triagem / atraso).
 *
 * Tudo determinístico: passamos `today` explícito onde aplicável, e usamos
 * vi.useFakeTimers pra fixar `Date.now()` em testes de aging.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { TaskStatus } from './types';
import {
  effEsforco,
  effTamanho,
  atrasada,
  diasAtraso,
  agingLevel,
  triageFailures,
  needsTriage,
  fmtDate,
  fmtDateShort,
  normalizeTag,
  matchesPrazoFilter,
  todayIso,
  validateSubetapaAdvance,
  missingFieldsForCurrentSubetapa,
} from './task-utils';

// ─── effEsforco / effTamanho ──────────────────────────────

describe('effEsforco', () => {
  it('retorna o valor declarado quando > 0', () => {
    expect(effEsforco({ esforco: 8 })).toBe(8);
    expect(effEsforco({ esforco: 0.5 })).toBe(0.5);
  });
  it('usa fallback de 4h quando esforco é 0 / null / undefined', () => {
    expect(effEsforco({ esforco: 0 })).toBe(4);
    expect(effEsforco({ esforco: null as unknown as number })).toBe(4);
  });
});

describe('effTamanho', () => {
  it.each([
    [1, 'mini'],
    [2, 'small'],
    [7.9, 'small'],
    [8, 'medio'],
    [23, 'medio'],
    [24, 'grande'],
    [79, 'grande'],
    [80, 'mini_projeto'],
    [200, 'mini_projeto'],
  ])('esforco=%s → %s', (esforco, expected) => {
    expect(effTamanho({ esforco })).toBe(expected);
  });
  it('esforco=0 cai pro fallback 4h → small', () => {
    expect(effTamanho({ esforco: 0 })).toBe('small');
  });
});

// ─── atrasada / diasAtraso ──────────────────────────────────────────────

describe('atrasada', () => {
  it('true quando prazo < today e não concluída', () => {
    expect(atrasada({ prazo: '2026-05-19', status: 'andamento' }, '2026-05-21')).toBe(true);
  });
  it('false quando prazo == today', () => {
    expect(atrasada({ prazo: '2026-05-21', status: 'andamento' }, '2026-05-21')).toBe(false);
  });
  it('false quando prazo > today', () => {
    expect(atrasada({ prazo: '2026-05-25', status: 'andamento' }, '2026-05-21')).toBe(false);
  });
  it('false quando task concluída, mesmo com prazo passado', () => {
    expect(atrasada({ prazo: '2025-01-01', status: 'concluido' }, '2026-05-21')).toBe(false);
  });
  it('false quando sem prazo', () => {
    expect(atrasada({ prazo: '', status: 'andamento' }, '2026-05-21')).toBe(false);
  });
});

describe('diasAtraso', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-21T12:00:00'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it('positivo quando prazo passou', () => {
    expect(diasAtraso({ prazo: '2026-05-18' })).toBe(3);
  });
  it('zero no dia do prazo', () => {
    expect(diasAtraso({ prazo: '2026-05-21' })).toBe(0);
  });
  it('negativo quando ainda no prazo', () => {
    expect(diasAtraso({ prazo: '2026-05-25' })).toBe(-4);
  });
  it('zero sem prazo', () => {
    expect(diasAtraso({ prazo: '' })).toBe(0);
  });
});

// ─── agingLevel ─────────────────────────────────────────────────────────

describe('agingLevel', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-05-21T12:00:00'));
  });
  afterEach(() => vi.useRealTimers());

  const daysAgo = (n: number) => Date.now() - n * 86400000;

  it('andamento: 7d=warn, 14d=stale', () => {
    expect(agingLevel({ status: 'andamento', statusEm: daysAgo(0) })).toBe('fresh');
    expect(agingLevel({ status: 'andamento', statusEm: daysAgo(7) })).toBe('warn');
    expect(agingLevel({ status: 'andamento', statusEm: daysAgo(14) })).toBe('stale');
  });
  it('bloqueado: 3d=warn, 7d=stale (mais agressivo)', () => {
    expect(agingLevel({ status: 'bloqueado', statusEm: daysAgo(2) })).toBe('fresh');
    expect(agingLevel({ status: 'bloqueado', statusEm: daysAgo(3) })).toBe('warn');
    expect(agingLevel({ status: 'bloqueado', statusEm: daysAgo(7) })).toBe('stale');
  });
  it('concluído = sempre fresh', () => {
    expect(agingLevel({ status: 'concluido', statusEm: daysAgo(365) })).toBe('fresh');
  });
});

// ─── triageFailures / needsTriage ───────────────────────────────────────

describe('triageFailures', () => {
  const base = {
    status: 'andamento' as TaskStatus,
    subetapa: 'escopo_definido',
    clienteId: 'c1',
    projetoId: 'pr1',
    pessoaId: 'p1',
    prazo: '2026-06-01',
    esforco: 8,
    prioridade: 'P2' as const,
  };

  it('vazio quando tudo preenchido (rank >= escopo_definido)', () => {
    expect(triageFailures(base)).toEqual([]);
  });
  it('vazio sempre pra task concluída', () => {
    expect(triageFailures({ ...base, status: 'concluido', pessoaId: '', clienteId: '', projetoId: '' })).toEqual([]);
  });
  it('cliente/projeto/responsável/prioridade são obrigatórios em qualquer rank', () => {
    const out = triageFailures({ ...base, subetapa: 'backlog', clienteId: '', projetoId: '', pessoaId: '', prioridade: '' });
    expect(out).toEqual(['sem cliente', 'sem projeto', 'sem responsável', 'sem prioridade']);
  });
  it('prazo/esforço só a partir de escopo_definido (rank 3)', () => {
    expect(triageFailures({ ...base, subetapa: 'priorizado', prazo: '', esforco: 0 })).toEqual([]);
    expect(triageFailures({ ...base, subetapa: 'escopo_definido', prazo: '', esforco: 0 })).toEqual(['sem prazo', 'sem esforço']);
    expect(triageFailures({ ...base, subetapa: 'em_desenvolvimento', prazo: '', esforco: 0 })).toEqual(['sem prazo', 'sem esforço']);
  });
  it('Onda 2.C · prioridade vazia também é falha de triagem', () => {
    expect(triageFailures({ ...base, prioridade: '' })).toEqual(['sem prioridade']);
  });
});

describe('needsTriage', () => {
  it('true se há ao menos uma falha', () => {
    expect(needsTriage({ status: 'andamento', subetapa: 'backlog', pessoaId: '', clienteId: 'c', projetoId: 'pr', prazo: '2026-06-01', esforco: 8, prioridade: 'P2' })).toBe(true);
  });
  it('false quando triada', () => {
    expect(needsTriage({ status: 'andamento', subetapa: 'escopo_definido', pessoaId: 'p', clienteId: 'c', projetoId: 'pr', prazo: '2026-06-01', esforco: 8, prioridade: 'P2' })).toBe(false);
  });
});

// ─── fmtDate / normalizeTag ─────────────────────────────────────────────

describe('fmtDate / fmtDateShort', () => {
  it('formata DD/MM/YYYY e DD/MM', () => {
    expect(fmtDate('2026-05-21')).toBe('21/05/2026');
    expect(fmtDateShort('2026-05-21')).toBe('21/05');
  });
  it('— pra null / undefined', () => {
    expect(fmtDate(null)).toBe('—');
    expect(fmtDateShort(undefined)).toBe('—');
  });
});

describe('normalizeTag', () => {
  it('slug lowercase, espaços viram hífen, trim, max 24 chars', () => {
    expect(normalizeTag('  Migração  Onda  0  ')).toBe('migração-onda-0');
    expect(normalizeTag('UI/UX')).toBe('ui/ux');
    const long = 'a'.repeat(40);
    expect(normalizeTag(long).length).toBe(24);
  });
  it('lida com null / undefined', () => {
    expect(normalizeTag(null as unknown as string)).toBe('');
  });
});

// ─── matchesPrazoFilter ─────────────────────────────────────────────────

describe('matchesPrazoFilter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // Quinta-feira, 21 de maio de 2026.
    vi.setSystemTime(new Date('2026-05-21T12:00:00'));
  });
  afterEach(() => vi.useRealTimers());

  const t = (prazo: string, status: TaskStatus = 'andamento') => ({ prazo, status });

  it('vazio passa tudo', () => {
    expect(matchesPrazoFilter(t('2099-01-01'), '')).toBe(true);
    expect(matchesPrazoFilter(t(''), '')).toBe(true);
  });
  it('atrasadas: prazo < hoje e não concluído', () => {
    expect(matchesPrazoFilter(t('2026-05-19'), 'atrasadas')).toBe(true);
    expect(matchesPrazoFilter(t('2026-05-21'), 'atrasadas')).toBe(false);
    expect(matchesPrazoFilter(t('2026-05-19', 'concluido'), 'atrasadas')).toBe(false);
  });
  it('semana: segunda a domingo da semana ISO atual (2026-05-18..24)', () => {
    expect(todayIso()).toBe('2026-05-21'); // sanity check
    expect(matchesPrazoFilter(t('2026-05-18'), 'semana')).toBe(true);
    expect(matchesPrazoFilter(t('2026-05-24'), 'semana')).toBe(true);
    expect(matchesPrazoFilter(t('2026-05-17'), 'semana')).toBe(false);
    expect(matchesPrazoFilter(t('2026-05-25'), 'semana')).toBe(false);
  });
  it('d7: hoje + 7 dias', () => {
    expect(matchesPrazoFilter(t('2026-05-21'), 'd7')).toBe(true);
    expect(matchesPrazoFilter(t('2026-05-28'), 'd7')).toBe(true);
    expect(matchesPrazoFilter(t('2026-05-29'), 'd7')).toBe(false);
    expect(matchesPrazoFilter(t('2026-05-20'), 'd7')).toBe(false); // anteriores não entram
  });
  it('mes: primeiro a último dia do mês atual', () => {
    expect(matchesPrazoFilter(t('2026-05-01'), 'mes')).toBe(true);
    expect(matchesPrazoFilter(t('2026-05-31'), 'mes')).toBe(true);
    expect(matchesPrazoFilter(t('2026-04-30'), 'mes')).toBe(false);
    expect(matchesPrazoFilter(t('2026-06-01'), 'mes')).toBe(false);
  });
  it('task sem prazo nunca passa em modo ativo', () => {
    expect(matchesPrazoFilter(t(''), 'semana')).toBe(false);
    expect(matchesPrazoFilter(t(''), 'd7')).toBe(false);
  });
});


// ─── Regras de etapa · revisão de campos (nov/2026) ─────────

describe('validateSubetapaAdvance (nov/2026)', () => {
  const base = { esforco: 8, escopo: [], tempoRealHoras: 3, criterioAceite: '', valorEntregue: '', solucaoImplementada: 'feito' };

  it('não exige escopo nem critério de aceite para avançar', () => {
    expect(validateSubetapaAdvance(base, 'em_definicao').ok).toBe(true);
    expect(validateSubetapaAdvance(base, 'em_desenvolvimento').ok).toBe(true);
  });

  it('continua exigindo esforço a partir de escopo definido', () => {
    expect(validateSubetapaAdvance({ ...base, esforco: 0 }, 'escopo_definido').ok).toBe(false);
  });

  it('conclui sem valor entregue, mas exige a solução implementada', () => {
    expect(validateSubetapaAdvance(base, 'concluido', { timeEntriesHours: 2 }).ok).toBe(true);
    expect(validateSubetapaAdvance({ ...base, solucaoImplementada: '' }, 'concluido', { timeEntriesHours: 2 }).ok).toBe(false);
  });

  it('tarefa interna conclui sem solução, mas ainda pede horas', () => {
    expect(validateSubetapaAdvance({ ...base, solucaoImplementada: '' }, 'concluido', { interna: true, timeEntriesHours: 1 }).ok).toBe(true);
    expect(validateSubetapaAdvance({ ...base, solucaoImplementada: '' }, 'concluido', { interna: true }).ok).toBe(false);
  });

  it('tempo real digitado à mão não libera concluir nem homologar sem horas lançadas (dez/2026)', () => {
    expect(validateSubetapaAdvance(base, 'concluido').ok).toBe(false);
    expect(validateSubetapaAdvance(base, 'em_homologacao').ok).toBe(false);
    expect(validateSubetapaAdvance(base, 'em_homologacao', { timeEntriesHours: 0.5 }).ok).toBe(true);
  });

  it('não cobra horas quando a etapa não mudou', () => {
    expect(validateSubetapaAdvance(base, 'concluido', { exigirHoras: false }).ok).toBe(true);
  });

  it('preenche o tempo real com a soma do Timesheet e ainda checa pré-requisitos', () => {
    const r = validateSubetapaAdvance({ ...base, tempoRealHoras: null }, 'em_homologacao', { timeEntriesHours: 2.345 });
    expect(r).toEqual({ ok: true, autoFillTempo: 2.35 });
    expect(validateSubetapaAdvance({ ...base, tempoRealHoras: null }, 'concluido', { timeEntriesHours: 2, hasOpenPreReqs: true }).ok).toBe(false);
  });
});

describe('missingFieldsForCurrentSubetapa (nov/2026)', () => {
  it('não marca escopo, critério nem valor entregue como faltando', () => {
    const faltando = missingFieldsForCurrentSubetapa({
      subetapa: 'concluido', status: 'concluido', prioridade: 'P2', pessoaId: 'p', clienteId: 'c', projetoId: 'pr',
      prazo: '2026-11-10', esforco: 4, escopo: [], tempoRealHoras: 2, criterioAceite: '', valorEntregue: '',
      solucaoImplementada: 'feito', motivoReabertura: '',
    });
    expect([...faltando]).toEqual([]);
  });
});
