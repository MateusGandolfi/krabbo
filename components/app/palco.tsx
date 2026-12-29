"use client";

import { usePathname } from "next/navigation";
import { createContext, use, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Cena, type Humor } from "./cena";
import { Tema } from "./tema";
import { Vidro } from "./vidro";

const Contexto = createContext<{ reagir: (humor: Humor) => void; espiar: (sim: boolean) => void }>({ reagir: () => {}, espiar: () => {} });
export const usePalco = () => use(Contexto);

const limitar = (n: number) => Math.max(-1, Math.min(1, n));

// Fica no layout: o caranguejo continua vivo entre entrar e criar conta.
export function Palco({ children }: { children: React.ReactNode }) {
  const cena = useRef<SVGSVGElement>(null);
  const caminho = usePathname();
  // O humor vale só para a tela em que aconteceu.
  const [estado, setEstado] = useState<{ humor: Humor; caminho: string }>({ humor: "calmo", caminho });
  const [espiando, espiar] = useState(false);
  const [naSenha, setNaSenha] = useState(false);
  // No PC, entrar fica à direita e criar conta à esquerda.
  const trocado = caminho !== "/entrar";
  const reagir = (humor: Humor) => setEstado({ humor, caminho });

  // Direto no estilo, sem renderizar de novo a cada movimento do mouse.
  function olhar(x: number, y: number) {
    const svg = cena.current;
    if (!svg) return;
    const caixa = svg.getBoundingClientRect();
    svg.style.setProperty("--gx", String(limitar((x - caixa.left - caixa.width / 2) / caixa.width * 2)));
    svg.style.setProperty("--gy", String(limitar((y - caixa.top - caixa.height / 2) / caixa.height * 2)));
  }
  function olharCampo(campo: HTMLInputElement) {
    const caixa = campo.getBoundingClientRect();
    olhar(caixa.left + Math.min(campo.value.length * 9, caixa.width), caixa.top + caixa.height / 2);
  }

  useEffect(() => {
    const mover = (e: PointerEvent) => {
      // Quem está digitando ganha do mouse parado em cima da tela.
      if (e.pointerType === "mouse" && !(document.activeElement instanceof HTMLInputElement)) olhar(e.clientX, e.clientY);
    };
    window.addEventListener("pointermove", mover, { passive: true });
    return () => window.removeEventListener("pointermove", mover);
  }, []);

  return (
    <Contexto value={{ reagir, espiar }}>
      <div className="relative flex min-h-dvh flex-col overflow-x-clip lg:grid lg:grid-cols-2">
        <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 z-20 lg:top-5 lg:right-5"><Tema /></div>
        <div className={cn("flex flex-col items-center justify-center pt-[max(1rem,env(safe-area-inset-top))] lg:p-10", trocado && "lg:order-last")}>
          <Cena ref={cena} humor={estado.caminho === caminho ? estado.humor : "calmo"} olhosFechados={naSenha} espiando={espiando} />
          <p className="mt-6 hidden max-w-[22ch] text-center text-3xl font-semibold tracking-tight text-balance lg:block 2xl:text-4xl">Do primeiro oi à entrega, sem perder ninguém.</p>
        </div>
        <main
          className="z-10 flex flex-1 items-start justify-center px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:items-center lg:p-10"
          onFocus={(e) => {
            if (!(e.target instanceof HTMLInputElement)) return;
            setNaSenha(e.target.dataset.senha !== undefined);
            olharCampo(e.target);
          }}
          onBlur={() => setNaSenha(false)}
          onInput={(e) => {
            if (estado.humor !== "calmo") reagir("calmo");
            if (e.target instanceof HTMLInputElement) olharCampo(e.target);
          }}
        >
          <Vidro className="w-full max-w-md p-6 sm:p-9">{children}</Vidro>
        </main>
      </div>
    </Contexto>
  );
}
