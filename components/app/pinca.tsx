"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useEffect, useRef, useState } from "react";
import { Marca } from "./marca";
import estilo from "./pinca.module.css";

const FECHA = 420, ABRE = 520, SEGURA = 260;
const esperar = (ms: number) => new Promise((pronto) => setTimeout(pronto, ms));

const Contexto = createContext<(href: string, opcoes?: { atualizar?: boolean }) => Promise<void>>(async () => {});
export const usePinca = () => use(Contexto);

// Troca de tela com a garra: duas lâminas fecham, a página muda por baixo e elas abrem.
// Fica no layout raiz para sobreviver à passagem do login para o app.
export function Pinca({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const caminho = usePathname();
  const cortina = useRef<HTMLDivElement>(null);
  const ocupada = useRef(false);
  const chegou = useRef<(() => void) | null>(null);
  const [fechada, setFechada] = useState(false);

  useEffect(() => chegou.current?.(), [caminho]);

  async function ir(href: string, { atualizar = false } = {}) {
    const raiz = cortina.current;
    if (ocupada.current) return;
    const mudar = () => { router.push(href); if (atualizar) router.refresh(); };
    if (!raiz || matchMedia("(prefers-reduced-motion: reduce)").matches) return mudar();
    ocupada.current = true;
    if (!atualizar) router.prefetch(href);
    const laminas = [...raiz.querySelectorAll<HTMLElement>("[data-lamina]")];
    const mover = (fechar: boolean) => Promise.all(laminas.map((l) => {
      const quadros = [{ transform: `translateX(${l.dataset.lamina === "e" ? "-102%" : "102%"})` }, { transform: "none" }];
      return l.animate(fechar ? quadros : quadros.reverse(), { duration: fechar ? FECHA : ABRE, easing: fechar ? "cubic-bezier(.6, 0, .3, 1)" : "cubic-bezier(.6, 0, .15, 1)", fill: "both" }).finished;
    }));
    try {
      const pagina = new Promise<void>((pronto) => { chegou.current = pronto; });
      const fechando = mover(true);
      raiz.style.visibility = "visible";
      setFechada(true);
      await fechando;
      document.documentElement.style.setProperty("--espera", ".45s");
      mudar();
      // Sem internet a página não chega: abre a tela em vez de prender a pessoa.
      await Promise.all([Promise.race([pagina, esperar(8000)]), esperar(SEGURA)]);
      setFechada(false);
      await mover(false);
    } finally {
      raiz.style.visibility = "";
      laminas.forEach((l) => l.getAnimations().forEach((a) => a.cancel()));
      chegou.current = null;
      ocupada.current = false;
      setFechada(false);
      setTimeout(() => document.documentElement.style.removeProperty("--espera"), 900);
    }
  }

  return (
    <Contexto value={ir}>
      {children}
      <div ref={cortina} aria-hidden data-fechada={fechada || undefined} className={estilo.cortina}>
        <div data-lamina="e" className={`${estilo.lamina} ${estilo.esquerda}`} />
        <div data-lamina="d" className={`${estilo.lamina} ${estilo.direita}`} />
        <Marca className={estilo.marca} />
      </div>
    </Contexto>
  );
}

export function LinkComPinca({ href, ...props }: { href: string; className?: string; children: React.ReactNode }) {
  const ir = usePinca();
  return <Link href={href} {...props} onClick={(e) => {
    // Abrir em outra aba continua funcionando.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void ir(href);
  }} />;
}
