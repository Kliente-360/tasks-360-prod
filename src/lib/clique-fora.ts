import type { MouseEvent } from 'react';

/**
 * Handlers para fechar um modal ao clicar no fundo (backdrop).
 *
 * Só fecha quando o clique COMEÇA e TERMINA no fundo. Selecionar texto
 * dentro do modal e soltar o mouse fora dele gera um `click` cujo alvo é
 * o fundo (ancestral comum entre mousedown e mouseup); sem essa checagem
 * o modal fechava e o usuário perdia o que tinha digitado.
 */
export function fecharAoClicarFora(fechar: () => void) {
  return {
    onMouseDown: (e: MouseEvent<HTMLElement>) => {
      e.currentTarget.dataset.inicioFora = e.target === e.currentTarget ? '1' : '';
    },
    onClick: (e: MouseEvent<HTMLElement>) => {
      const comecouFora = e.currentTarget.dataset.inicioFora === '1';
      e.currentTarget.dataset.inicioFora = '';
      if (comecouFora && e.target === e.currentTarget) fechar();
    },
  };
}
