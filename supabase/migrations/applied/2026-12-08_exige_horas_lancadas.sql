-- Horas lançadas no Timesheet passam a ser exigidas de verdade ao entrar em
-- homologação, revisão, pronta para produção, implantação ou concluída.
--
-- Antes o "tempo real" digitado à mão (tasks.tempo_real_horas) valia como
-- horas, e uma tarefa ia de Desenvolvimento direto para Concluída sem nenhum
-- lançamento (#01529, 08/12/2026). Agora conta só a soma de time_entries.
--
-- 1) horas_lancadas_tarefa(task): total de horas lançadas por todo o time.
--    O app usa para o pré-aviso, porque pela RLS um interno só enxerga os
--    próprios lançamentos e somaria menos do que existe.
-- 2) Trigger em tasks: barra a mudança de etapa para essas subetapas quando
--    a tarefa não tem horas lançadas. Vale para quem usa o app (auth.uid()
--    presente). Chamadas de serviço (ingestão do Salesforce/IA) ficam de fora;
--    o MCP (update-task) faz a mesma checagem na edge function.

create or replace function public.horas_lancadas_tarefa(p_task_id uuid)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select case
    when app_pessoa_role() in ('admin', 'interno') then
      coalesce((
        select sum(extract(epoch from (coalesce(ended_at, now()) - started_at)) / 3600)
        from public.time_entries
        where task_id = p_task_id
      ), 0)
    else null
  end;
$$;

grant execute on function public.horas_lancadas_tarefa(uuid) to authenticated;

create or replace function public.trg_exige_horas_lancadas()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_horas numeric;
begin
  if auth.uid() is null then
    return new;
  end if;
  if new.subetapa is not distinct from old.subetapa then
    return new;
  end if;
  if new.subetapa not in ('em_homologacao', 'em_revisao', 'pronto_producao', 'em_implantacao', 'concluido') then
    return new;
  end if;

  select coalesce(sum(extract(epoch from (coalesce(ended_at, now()) - started_at)) / 3600), 0)
    into v_horas
    from public.time_entries
    where task_id = new.id;

  if v_horas <= 0 then
    raise exception 'Lance as horas no Timesheet antes de avançar a tarefa.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_exige_horas_lancadas on public.tasks;
create trigger trg_exige_horas_lancadas
  before update of subetapa on public.tasks
  for each row execute function public.trg_exige_horas_lancadas();
