'use client';

import { useState } from 'react';
import { fmtNumero } from '@/lib/format';

/** Número da tarefa (#00123) no cabeçalho dos modais: clicar copia */
export function NumeroTarefa({ numero }: { numero?: number | null }) {
  const [copiado, setCopiado] = useState(false);
  if (!numero) return null;
  const texto = fmtNumero(numero);
  return (
    <button
      type="button"
      className="num-tarefa"
      title="Copiar o número da tarefa"
      onClick={() => {
        void navigator.clipboard?.writeText(texto).then(() => {
          setCopiado(true);
          setTimeout(() => setCopiado(false), 1200);
        });
      }}
    >
      {copiado ? 'copiado' : texto}
    </button>
  );
}
