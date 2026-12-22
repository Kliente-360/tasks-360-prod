'use client';

import { useEffect, useMemo, useRef } from 'react';

/**
 * Lista ancorada embaixo (estilo WhatsApp) · dez/2026.
 *
 * Fica presa na última mensagem enquanto a pessoa não rolar para cima.
 * Desce quando o elemento aparece (no celular a conversa nasce escondida
 * atrás da aba Detalhes), quando entram itens e quando algo muda de altura
 * (imagem terminando de carregar). `grudar()` volta a prender no fim (ex.: ao
 * enviar uma mensagem).
 */
export function useAncoraFim(el: HTMLElement | null) {
  const grudadoRef = useRef(true);

  useEffect(() => {
    if (!el) return;
    grudadoRef.current = true;
    const descer = () => {
      if (grudadoRef.current && el.clientHeight > 0) el.scrollTop = el.scrollHeight;
    };
    const onScroll = () => {
      if (el.clientHeight === 0) return;
      grudadoRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const ro = new ResizeObserver(descer);
    const observarFilhos = () => Array.from(el.children).forEach((c) => ro.observe(c));
    ro.observe(el);
    observarFilhos();
    const mo = new MutationObserver(() => { observarFilhos(); descer(); });
    mo.observe(el, { childList: true });
    descer();
    return () => {
      el.removeEventListener('scroll', onScroll);
      ro.disconnect();
      mo.disconnect();
    };
  }, [el]);

  return useMemo(
    () => ({
      grudar: () => {
        grudadoRef.current = true;
        if (el) el.scrollTop = el.scrollHeight;
      },
      grudado: () => grudadoRef.current,
    }),
    [el],
  );
}
