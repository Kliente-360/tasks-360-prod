'use client';

/**
 * Modal de criar/editar Pessoa.
 *
 * Pós-refactor v1.02.226: Supabase JS direto do client (sem Server Action
 * + Drizzle).
 */

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import type { ClienteOption } from './projeto-modal';
import { useData } from '@/lib/data-store';
import { createClient } from '@/lib/supabase/client';
import { pessoaFromDb } from '@/lib/adapters';
import { SKILL_GROUPS } from '@/lib/task-constants';
import { fecharAoClicarFora } from '@/lib/clique-fora';

export type PessoaInitial = {
  id: string;
  nome: string;
  email: string | null;
  role: 'admin' | 'interno' | 'cliente';
  clienteId: string | null;
  clientePrincipalId: string | null;
  clienteSecundarioId: string | null;
  capacidadeHorasSemana: number | string | null;
  skills: string[];
  senioridade: string | null;
  acessoPortal?: 'completo' | 'leitura';
  /** Não lança horas como rotina: fica fora da média por dia do Timesheet */
  foraMediaHoras?: boolean;
};

export const BLANK: PessoaInitial = {
  id: '',
  nome: '',
  email: '',
  role: 'interno',
  clienteId: null,
  clientePrincipalId: null,
  clienteSecundarioId: null,
  capacidadeHorasSemana: 40,
  skills: [],
  senioridade: '',
  acessoPortal: 'completo',
  foraMediaHoras: false,
};

export function PessoaModal({
  initial,
  clientes,
  onClose,
}: {
  initial: PessoaInitial;
  clientes: ClienteOption[];
  onClose: () => void;
}) {
  const [nome, setNome] = useState(initial.nome);
  const [email, setEmail] = useState(initial.email ?? '');
  const [role, setRole] = useState<PessoaInitial['role']>(initial.role);
  const [clienteId, setClienteId] = useState(initial.clienteId ?? '');
  const [clientePrincipalId, setClientePrincipalId] = useState(initial.clientePrincipalId ?? '');
  const [clienteSecundarioId, setClienteSecundarioId] = useState(initial.clienteSecundarioId ?? '');
  const [capacidade, setCapacidade] = useState(
    initial.capacidadeHorasSemana == null ? '40' : String(initial.capacidadeHorasSemana),
  );
  const [skills, setSkills] = useState<string[]>(initial.skills);
  const [senioridade, setSenioridade] = useState(initial.senioridade ?? '');
  const [acessoPortal, setAcessoPortal] = useState<'completo' | 'leitura'>(initial.acessoPortal ?? 'completo');
  const [foraMediaHoras, setForaMediaHoras] = useState(initial.foraMediaHoras ?? false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const nomeRef = useRef<HTMLInputElement | null>(null);
  const { upsertPessoa } = useData();

  useEffect(() => {
    nomeRef.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = useCallback(() => {
    setErr(null);
    const nomeTrim = nome.trim();
    const emailTrim = (email || '').trim().toLowerCase();
    if (!nomeTrim) {
      setErr('Dê um nome à pessoa.');
      return;
    }
    if (role === 'cliente' && !clienteId) {
      setErr('Cliente externo precisa de um cliente vinculado.');
      return;
    }
    // Bucket D · Onda 2.E · gates de disciplina pra staff (admin/interno):
    //  - senioridade obrigatória (2.11)
    //  - skills mínimo 2 (2.10)
    //  - capacidade > 0 (2.12) — força revisão consciente do default 40
    if (role !== 'cliente') {
      if (!senioridade) {
        setErr('Senioridade é obrigatória.');
        return;
      }
      if (!skills || skills.length < 2) {
        setErr('Marque ao menos 2 skills.');
        return;
      }
      const capNumCheck = Number(capacidade) || 0;
      if (capNumCheck <= 0) {
        setErr('Capacidade semanal (h) deve ser > 0.');
        return;
      }
    }
    const capNum =
      capacidade === '' || capacidade == null ? 40 : Number(capacidade) || 40;
    const row = {
      nome: nomeTrim,
      email: emailTrim || null,
      role: role || 'interno',
      cliente_id: role === 'cliente' ? clienteId || null : null,
      cliente_principal_id: role !== 'cliente' ? clientePrincipalId || null : null,
      cliente_secundario_id: role !== 'cliente' ? clienteSecundarioId || null : null,
      capacidade_horas_semana: role !== 'cliente' ? capNum : 40,
      skills: role !== 'cliente' ? skills : [],
      senioridade: role !== 'cliente' ? senioridade || null : null,
      acesso_portal: role === 'cliente' ? acessoPortal : 'completo',
      fora_media_horas: role !== 'cliente' ? foraMediaHoras : false,
    };
    startTransition(async () => {
      const sb = createClient();
      const { data, error } = initial.id
        ? await sb.from('pessoas').update(row).eq('id', initial.id).select().single()
        : await sb.from('pessoas').insert(row).select().single();
      if (error || !data) {
        // Índice pessoas_email_unico: um e-mail só pode ter um cadastro
        setErr(
          error?.code === '23505'
            ? 'Este e-mail já está cadastrado em outra pessoa. Use outro e-mail ou edite o cadastro existente.'
            : error?.message || 'Falha ao salvar.',
        );
        return;
      }
      upsertPessoa(pessoaFromDb(data as Record<string, unknown>));
      onClose();
    });
  }, [
    initial.id,
    nome,
    email,
    role,
    clienteId,
    clientePrincipalId,
    clienteSecundarioId,
    capacidade,
    skills,
    senioridade,
    acessoPortal,
    foraMediaHoras,
    onClose,
    upsertPessoa,
  ]);

  const isCliente = role === 'cliente';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center modal-bg p-4"
      {...fecharAoClicarFora(onClose)}
    >
      {/* text-left: o modal é renderizado dentro da célula de ações da tabela,
          que alinha à direita */}
      <div className="card max-w-lg w-full p-5 md:p-6 text-left" role="dialog" aria-label="Editar pessoa">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-brand text-lg font-semibold">
            {initial.id ? 'Editar pessoa' : 'Nova pessoa'}
          </h2>
          <button type="button" className="icon-btn text-muted" onClick={onClose} aria-label="Fechar">
            ×
          </button>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="lbl">Nome</label>
              <input
                ref={nomeRef}
                type="text"
                className="inp"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Nome completo"
                autoComplete="off"
              />
            </div>
            <div>
              <label className="lbl">Email</label>
              <input
                type="email"
                className="inp"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="pessoa@kliente360.com"
                autoComplete="off"
              />
            </div>
          </div>

          <div>
            <label className="lbl">Papel</label>
            <select
              className="inp"
              value={role}
              onChange={(e) => setRole(e.target.value as PessoaInitial['role'])}
            >
              <option value="admin">Admin</option>
              <option value="interno">Interno</option>
              <option value="cliente">Cliente externo</option>
            </select>
          </div>

          {isCliente && (
            <div>
              <label className="lbl">Cliente vinculado</label>
              <select
                className="inp"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
              >
                <option value="">—</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          {isCliente && (
            <div>
              <label className="lbl">Acesso no portal</label>
              <select
                className="inp"
                value={acessoPortal}
                onChange={(e) => setAcessoPortal(e.target.value as 'completo' | 'leitura')}
              >
                <option value="completo">Completo · abre solicitações</option>
                <option value="leitura">Somente leitura · não abre solicitações</option>
              </select>
            </div>
          )}

          {!isCliente && (
            <div className="hidden md:block space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="lbl">Cliente principal</label>
                  <select
                    className="inp"
                    value={clientePrincipalId}
                    onChange={(e) => setClientePrincipalId(e.target.value)}
                  >
                    <option value="">—</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="lbl">Cliente secundário</label>
                  <select
                    className="inp"
                    value={clienteSecundarioId}
                    onChange={(e) => setClienteSecundarioId(e.target.value)}
                  >
                    <option value="">—</option>
                    {clientes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="lbl">Senioridade <span className="text-danger">*</span></label>
                  <select
                    className="inp"
                    value={senioridade}
                    onChange={(e) => setSenioridade(e.target.value)}
                  >
                    <option value="">—</option>
                    <option value="junior">Júnior</option>
                    <option value="pleno">Pleno</option>
                    <option value="senior">Sênior</option>
                    <option value="lead">Lead</option>
                  </select>
                </div>
                <div>
                  <label className="lbl">Capacidade (h/sem) <span className="text-danger">*</span></label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    className="inp"
                    value={capacidade}
                    onChange={(e) => setCapacidade(e.target.value)}
                  />
                </div>
              </div>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={foraMediaHoras}
                  onChange={(e) => setForaMediaHoras(e.target.checked)}
                />
                <span className="text-sm">
                  Não somar horas na média
                  <span className="block text-[11px] text-muted">
                    Para quem não lança horas como rotina. As horas continuam no Timesheet, só ficam fora da média por dia do time.
                  </span>
                </span>
              </label>

              <div>
                <label className="lbl">Skills <span className="text-danger">*</span> <span className="text-[11px] text-muted font-normal">(mínimo 2)</span></label>
                <div className="flex flex-col gap-2 mt-1">
                  {SKILL_GROUPS.map((g) => (
                    <div key={g.group}>
                      <div className="text-[10px] uppercase tracking-wide text-muted mb-1">{g.group}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {g.values.map((skill) => {
                          const active = skills.includes(skill);
                          return (
                            <button
                              key={skill}
                              type="button"
                              onClick={() =>
                                setSkills(active ? skills.filter((s) => s !== skill) : [...skills, skill])
                              }
                              className={`text-xs px-2 py-1 rounded border transition-colors ${
                                active
                                  ? 'bg-[var(--green-action)] border-[var(--green-action)] text-white font-medium'
                                  : 'bg-[var(--surface-3)] border-[var(--line)] text-muted hover:border-[var(--brand)] hover:text-[var(--brand)]'
                              }`}
                            >
                              {skill}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {err && <div className="text-sm text-[color:var(--danger)] mt-3">{err}</div>}

        <div className="flex justify-end gap-2 mt-5">
          <button type="button" className="btn" onClick={onClose} disabled={pending}>
            cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={submit}
            disabled={pending || !nome.trim()}
          >
            {pending ? 'salvando…' : initial.id ? 'salvar' : 'criar'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function NewPessoaButton({ clientes }: { clientes: ClienteOption[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-primary text-xs" onClick={() => setOpen(true)}>
        + novo
      </button>
      {open && <PessoaModal initial={BLANK} clientes={clientes} onClose={() => setOpen(false)} />}
    </>
  );
}

export function EditPessoaButton({
  pessoa,
  clientes,
}: {
  pessoa: PessoaInitial;
  clientes: ClienteOption[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-ghost-sm" onClick={() => setOpen(true)}>
        editar
      </button>
      {open && <PessoaModal initial={pessoa} clientes={clientes} onClose={() => setOpen(false)} />}
    </>
  );
}
