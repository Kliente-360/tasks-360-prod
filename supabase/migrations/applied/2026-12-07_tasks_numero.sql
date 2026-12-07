-- Número da tarefa (#00001…), estilo ticket: único, sequencial, nunca reaproveitado.
-- As existentes são numeradas pela data e hora de criação. O UPDATE de
-- backfill roda com o webhook do Salesforce desligado só dentro desta
-- transação (mudar qualquer coluna dispararia task.updated para VB, CTF e
-- Bodytech). Os demais gatilhos de UPDATE não alteram nada aqui (conferido).
begin;

alter table public.tasks add column if not exists numero integer;
create sequence if not exists public.tasks_numero_seq;

alter table public.tasks disable trigger webhook_task_update;
with ordem as (
  select id, row_number() over (order by criado_em, id) as n from public.tasks
)
update public.tasks t set numero = o.n from ordem o where o.id = t.id;
alter table public.tasks enable trigger webhook_task_update;

select setval('public.tasks_numero_seq', (select coalesce(max(numero), 0) from public.tasks) + 1, false);
alter table public.tasks alter column numero set default nextval('public.tasks_numero_seq');
alter table public.tasks alter column numero set not null;
alter table public.tasks add constraint tasks_numero_unico unique (numero);
alter sequence public.tasks_numero_seq owned by public.tasks.numero;

commit;
