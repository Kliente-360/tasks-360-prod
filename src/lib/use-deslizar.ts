'use client';

import { useEffect, useRef } from 'react';

/**
 * Gesto horizontal no celular (dez/2026) · usado no modal da tarefa:
 * deslizar para a direita fecha, para a esquerda abre a próxima tarefa.
 *
 * - Só em telas < 640px e com um dedo.
 * - Ignora o toque que começa em campo de texto ou em área que rola na
 *   horizontal (faixa de etiquetas, abas, tabelas): ali o dedo é do conteúdo.
 * - O elemento acompanha o dedo; passou do limite (ou foi rápido), sai da tela
 *   e chama a ação. Se a ação não fechar/trocar (ex.: falha ao salvar), volta.
 */
// A próxima tarefa entra pela direita (o modal remonta ao trocar)
let entrarPelaDireita = false;

export function useDeslizar(
  ref: React.RefObject<HTMLElement | null>,
  acoes: { direita?: () => unknown; esquerda?: () => unknown },
) {
  const acoesRef = useRef(acoes);
  acoesRef.current = acoes;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let dx = 0;
    let eixo: 'h' | 'v' | null = null;
    let ativo = false;

    const ignorar = (alvo: EventTarget | null): boolean => {
      let n = alvo as HTMLElement | null;
      while (n && n !== el) {
        if (n.matches('input, textarea, select, [contenteditable="true"], [data-sem-deslizar]')) return true;
        if (n.scrollWidth > n.clientWidth + 2) {
          const ox = getComputedStyle(n).overflowX;
          if (ox === 'auto' || ox === 'scroll') return true;
        }
        n = n.parentElement;
      }
      return false;
    };

    const posicionar = (x: number, animar: boolean) => {
      el.style.transition = animar ? 'transform 200ms ease-out, opacity 200ms ease-out' : 'none';
      el.style.transform = x ? `translateX(${x}px)` : '';
      el.style.opacity = x ? String(Math.max(0.4, 1 - Math.abs(x) / (window.innerWidth * 1.4))) : '';
    };

    const onStart = (e: TouchEvent) => {
      ativo = false;
      eixo = null;
      dx = 0;
      if (window.innerWidth >= 640 || e.touches.length !== 1) return;
      if (ignorar(e.target)) return;
      ativo = true;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = Date.now();
    };

    const onMove = (e: TouchEvent) => {
      if (!ativo) return;
      const ddx = e.touches[0].clientX - x0;
      const ddy = e.touches[0].clientY - y0;
      if (!eixo) {
        if (Math.abs(ddx) < 10 && Math.abs(ddy) < 10) return;
        eixo = Math.abs(ddx) > Math.abs(ddy) * 1.3 ? 'h' : 'v';
        if (eixo === 'v') { ativo = false; return; }
      }
      e.preventDefault();
      const permitido = ddx > 0 ? !!acoesRef.current.direita : !!acoesRef.current.esquerda;
      // Sem ação para o lado: resiste (elástico)
      dx = permitido ? ddx : ddx / 5;
      posicionar(dx, false);
    };

    const onEnd = async () => {
      if (!ativo || eixo !== 'h') { ativo = false; return; }
      ativo = false;
      const vel = Math.abs(dx) / Math.max(1, Date.now() - t0);
      const acao = dx > 0 ? acoesRef.current.direita : acoesRef.current.esquerda;
      const passou = Math.abs(dx) > Math.min(110, window.innerWidth * 0.28) || (vel > 0.5 && Math.abs(dx) > 40);
      if (!acao || !passou) { posicionar(0, true); return; }
      posicionar(dx > 0 ? window.innerWidth : -window.innerWidth, true);
      await new Promise((r) => setTimeout(r, 180));
      entrarPelaDireita = dx < 0;
      try {
        await acao();
      } finally {
        // Dá tempo do React desmontar; se continua na tela (ex.: salvamento
        // falhou), volta ao lugar
        await new Promise((r) => setTimeout(r, 150));
        if (el.isConnected) {
          entrarPelaDireita = false;
          posicionar(0, true);
        }
      }
    };

    if (entrarPelaDireita) {
      entrarPelaDireita = false;
      posicionar(window.innerWidth, false);
      requestAnimationFrame(() => requestAnimationFrame(() => posicionar(0, true)));
    }

    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onEnd);
    return () => {
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onEnd);
    };
  }, [ref]);
}
