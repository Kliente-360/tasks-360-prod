-- Nota do lançamento de horas vira comentário interno na conversa da tarefa.
--
-- Vale para todo caminho que grava em time_entries (cronômetro, lançamento
-- manual, edição no Timesheet, MCP log_horas): o comentário sai com o prefixo
-- "[timesheet]", autor = quem lançou as horas, sempre interno
-- (visivel_cliente = false). Comentário interno não dispara webhook do
-- Salesforce nem notificação de cliente (gates nos triggers de task_comments).
--
-- Quando gera:
--   - INSERT com nota preenchida;
--   - UPDATE em que a nota passa de vazia para preenchida (ex.: parar o
--     cronômetro com nota). Corrigir uma nota que já existia não gera outro
--     comentário, para não duplicar a conversa.

create or replace function public.trg_time_entry_nota_comentario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nota text := btrim(coalesce(new.note, ''));
  v_autor text;
begin
  if v_nota = '' then
    return new;
  end if;
  if tg_op = 'UPDATE' and btrim(coalesce(old.note, '')) <> '' then
    return new;
  end if;

  select nome into v_autor from public.pessoas where id = new.pessoa_id;

  insert into public.task_comments (task_id, body, author, author_pessoa_id, visivel_cliente, from_cliente, posted_em)
  values (new.task_id, '[timesheet] ' || v_nota, coalesce(v_autor, 'app'), new.pessoa_id, false, false, now());

  return new;
exception when others then
  -- O comentário nunca impede o lançamento de horas.
  return new;
end;
$$;

drop trigger if exists trg_time_entry_nota_comentario on public.time_entries;
create trigger trg_time_entry_nota_comentario
  after insert or update of note on public.time_entries
  for each row execute function public.trg_time_entry_nota_comentario();
