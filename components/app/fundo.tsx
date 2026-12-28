"use client";

import { useEffect } from "react";

// Preto com um respiro de vermelho. E a luz que acompanha o mouse na beirada de cada vidro.
export function Fundo() {
  useEffect(() => {
    let ultimo: HTMLElement | null = null;
    const mover = (e: PointerEvent) => {
      const el = (e.target as Element).closest<HTMLElement>(".vidro");
      if (ultimo && ultimo !== el) ultimo.style.removeProperty("--luz");
      ultimo = el;
      if (!el || e.pointerType !== "mouse") return;
      const caixa = el.getBoundingClientRect();
      el.style.setProperty("--x", `${e.clientX - caixa.left}px`);
      el.style.setProperty("--y", `${e.clientY - caixa.top}px`);
      el.style.setProperty("--luz", "1");
    };
    document.addEventListener("pointermove", mover, { passive: true });
    return () => document.removeEventListener("pointermove", mover);
  }, []);
  return <div className="fundo" aria-hidden />;
}
