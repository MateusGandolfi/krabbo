"use client";

import { cn } from "@/lib/utils";

const BORDA = 26; // largura da faixa que entorta, em px
const FORCA = 60; // quanto a imagem de trás é puxada, em px
const PASSO = 3; // o mapa é suave: um terço da resolução basta
let ultimo = 0;

// Cada ponto do mapa diz de onde a luz vem: vermelho = horizontal, verde = vertical, 128 = parado.
function mapa(largura: number, altura: number, raio: number) {
  const w = Math.max(1, Math.round(largura / PASSO));
  const h = Math.max(1, Math.round(altura / PASSO));
  const tela = document.createElement("canvas");
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext("2d")!;
  const img = ctx.createImageData(w, h);
  const r = Math.min(raio, largura / 2, altura / 2);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) * (largura / w) - largura / 2;
      const y = (j + 0.5) * (altura / h) - altura / 2;
      const qx = Math.abs(x) - largura / 2 + r;
      const qy = Math.abs(y) - altura / 2 + r;
      const canto = qx > 0 && qy > 0;
      const dentro = canto ? r - Math.hypot(qx, qy) : Math.min(r - qx, r - qy);
      const curva = Math.max(0, 1 - Math.max(0, dentro) / BORDA) ** 2;
      const tamanho = canto ? Math.hypot(qx, qy) || 1 : 1;
      const nx = canto ? qx / tamanho : qx > qy ? 1 : 0;
      const ny = canto ? qy / tamanho : qx > qy ? 0 : 1;
      const p = (j * w + i) * 4;
      img.data[p] = 128 - Math.sign(x) * nx * curva * 127;
      img.data[p + 1] = 128 - Math.sign(y) * ny * curva * 127;
      img.data[p + 2] = 128;
      img.data[p + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return tela.toDataURL();
}

// Entorta o que está atrás do elemento, como a beirada de um vidro grosso. Só o Chromium aceita filtro SVG
// no fundo; nos outros navegadores fica o desfoque do CSS.
export function refratar(el: HTMLElement | null) {
  if (!el || !("userAgentData" in navigator) || matchMedia("(prefers-reduced-transparency: reduce)").matches) return;
  const id = `vidro-${++ultimo}`;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.style.cssText = "position:absolute;width:0;height:0;pointer-events:none";
  document.body.append(svg);
  let feito = "";
  let espera = 0;
  const desenhar = () => {
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const medida = `${w}x${h}`;
    if (!w || !h || medida === feito) return;
    feito = medida;
    const url = mapa(w, h, parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0);
    svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${url}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="mapa"/><feDisplacementMap in="SourceGraphic" in2="mapa" scale="${FORCA * 2}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    // Janela e menu cobrem texto: precisam de mais desfoque que um painel sobre o fundo.
    el.style.backdropFilter = `blur(${el.classList.contains("vidro") ? 5 : 16}px) url(#${id}) saturate(1.35)`;
  };
  const olho = new ResizeObserver(() => { clearTimeout(espera); espera = window.setTimeout(desenhar, feito ? 120 : 0); });
  olho.observe(el);
  return () => { olho.disconnect(); clearTimeout(espera); svg.remove(); };
}

export function Vidro({ className, ...props }: React.ComponentProps<"div">) {
  return <div ref={refratar} className={cn("vidro", className)} {...props} />;
}
