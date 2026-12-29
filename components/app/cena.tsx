import type { Ref } from "react";
import estilo from "./cena.module.css";

export type Humor = "calmo" | "erro" | "sucesso";

const CLARO = "#ff6a5e", VERMELHO = "#e8332f", ESCURO = "#a8161c";

// As facetas são as mesmas de app/icon.svg, separadas em partes que se mexem.
function Garra({ lado, tons }: { lado: "esquerda" | "direita"; tons: [string, string, string] }) {
  const x = (pontos: string) => (lado === "esquerda" ? pontos : pontos.split(" ").map((p) => { const [a, b] = p.split(","); return `${64 - Number(a)},${b}`; }).join(" "));
  return (
    <g className={`${estilo.garra} ${estilo[lado]}`}>
      <polygon points={x("11,32 20,24 23,35")} fill={tons[2]} />
      <polygon className={estilo.dedo} points={x("4,9 11,20 4,27")} fill={tons[1]} />
      <polygon points={x("11,20 19,8 20,24 11,32 4,27")} fill={tons[0]} />
    </g>
  );
}

export function Cena({ humor, olhosFechados = false, espiando = false, ref }: { humor: Humor; olhosFechados?: boolean; espiando?: boolean; ref?: Ref<SVGSVGElement> }) {
  return (
    <svg ref={ref} viewBox="0 60 760 370" aria-hidden data-humor={humor} data-fechados={olhosFechados || undefined} data-espiando={espiando || undefined}
      className={`${estilo.cena} h-[min(30dvh,15rem)] w-full overflow-visible lg:h-auto lg:max-h-[58dvh] lg:max-w-4xl`}>
      <ellipse className={estilo.chao} cx="380" cy="412" rx="250" ry="9" />

      {/* Um board, com um cartão andando pelas etapas */}
      <g className={estilo.surge}>
        <g className={estilo.flutua}>
          <rect className={estilo.papel} x="8" y="96" width="172" height="150" rx="20" />
          {[24, 72, 120].map((x) => <rect key={x} className={estilo.coluna} x={x} y="114" width="42" height="114" rx="9" />)}
          <rect className={estilo.linha} x="30" y="150" width="30" height="20" rx="5" />
          <rect className={estilo.linha} x="30" y="176" width="30" height="20" rx="5" />
          <rect className={estilo.linha} x="78" y="150" width="30" height="20" rx="5" />
          <rect className={estilo.cartao} x="30" y="122" width="30" height="22" rx="5" fill={VERMELHO} />
        </g>
      </g>

      {/* A resposta chegando */}
      <g className={`${estilo.surge} ${estilo.depois}`}>
        <g className={`${estilo.flutua} ${estilo.outroRitmo}`}>
          <path className={estilo.papel} d="M612 96h112a20 20 0 0 1 20 20v44a20 20 0 0 1-20 20h-84l-30 26 4-28a20 20 0 0 1-18-20v-42a20 20 0 0 1 16-20Z" />
          <g className={estilo.pontos}>{[640, 668, 696].map((x) => <path key={x} d={`M${x - 8} 138l8-9 8 9-8 9Z`} fill={VERMELHO} />)}</g>
        </g>
      </g>

      <g transform="translate(188 60) scale(6)">
        <g data-caranguejo className={estilo.caranguejo}>
          <g className={estilo.patas}>
            <polygon points="11,41 2,45 14,46" fill={ESCURO} /><polygon points="16,48 9,57 22,53" fill={ESCURO} />
          </g>
          <g className={`${estilo.patas} ${estilo.outroPasso}`}>
            <polygon points="53,41 62,45 50,46" fill={ESCURO} /><polygon points="48,48 55,57 42,53" fill={ESCURO} />
          </g>
          <g className={estilo.respira}>
            <polygon points="32,28 51,37 41,52 23,52 13,37" fill={VERMELHO} />
            <polygon points="32,28 51,37 13,37" fill={CLARO} opacity=".35" />
            <g className={estilo.rosto}>
              <g className={estilo.abertos}>
                <ellipse className={estilo.olho} cx="25.6" cy="41" rx="1.7" ry="2.3" />
                <ellipse className={`${estilo.olho} ${estilo.olhoDireito}`} cx="38.4" cy="41" rx="1.7" ry="2.3" />
              </g>
              <path className={estilo.fechado} d="M23.3 41q2.3 1.9 4.6 0" />
              <path className={`${estilo.fechado} ${estilo.fechadoDireito}`} d="M36.1 41q2.3 1.9 4.6 0" />
              <path className={estilo.sorriso} d="M29.4 45.6q2.6 2.6 5.2 0" />
              <path className={estilo.triste} d="M29.8 47.6q2.2-2.3 4.4 0" />
              <path className={estilo.alegre} d="M28.9 45h6.2q-.5 4.1-3.1 4.1t-3.1-4.1Z" />
            </g>
            <Garra lado="esquerda" tons={[CLARO, VERMELHO, ESCURO]} />
            <Garra lado="direita" tons={[CLARO, VERMELHO, ESCURO]} />
          </g>
        </g>
      </g>
    </svg>
  );
}
