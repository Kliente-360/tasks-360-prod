import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Total de horas lançadas na tarefa por todo o time. Pela RLS um interno só
 * enxerga os próprios lançamentos (e o store guarda só 90 dias), então a soma
 * local pode ser menor do que existe: quando ela dá zero, pergunta ao banco.
 */
export async function horasLancadasTarefa(sb: SupabaseClient, taskId: string, somaLocal = 0): Promise<number> {
  if (somaLocal > 0) return somaLocal;
  const { data, error } = await sb.rpc('horas_lancadas_tarefa', { p_task_id: taskId });
  if (error || data == null) return somaLocal;
  return Number(data) || 0;
}
