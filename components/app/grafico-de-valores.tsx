import { plural, reais } from "@/lib/formato";
import type { Mes } from "@/lib/numeros";

const curto = (v: number) => (v >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : String(v));
const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00:00Z`).toLocaleDateString("pt-BR", { month: "short", timeZone: "UTC" }).replace(".", "");

// Teto redondo, para a escala não terminar em número quebrado.
function teto(valor: number) {
  const base = 10 ** Math.floor(Math.log10(Math.max(valor, 1)));
  return [1, 1.2, 1.6, 2, 3, 4, 6, 8, 10].map((n) => n * base).find((n) => n >= valor)!;
}

export function GraficoDeValores({ meses }: { meses: Mes[] }) {
  const alto = teto(Math.max(1000, ...meses.flatMap((m) => [m.estimado, m.cobrado])));
  const x = (i: number) => ((i + 0.5) / meses.length) * 100;
  const y = (v: number) => 100 - (v / alto) * 100;
  // Curva que não passa dos pontos: o acumulado nunca parece cair.
  const linha = (campo: "estimado" | "cobrado") => meses.reduce((d, m, i) => {
    if (!i) return `M${x(0)} ${y(m[campo])}`;
    const meio = (x(i - 1) + x(i)) / 2;
    return `${d}C${meio} ${y(meses[i - 1][campo])} ${meio} ${y(m[campo])} ${x(i)} ${y(m[campo])}`;
  }, "");
  const area = (campo: "estimado" | "cobrado") => `${linha(campo)}L${x(meses.length - 1)} 100L${x(0)} 100Z`;

  return (
    <div className="relative mt-5 h-60 pb-6 pl-14 text-xs text-muted-foreground tabular-nums">
      <div className="relative h-full">
        {[1, 0.75, 0.5, 0.25, 0].map((f) => (
          <div key={f} className="absolute inset-x-0 border-t border-dashed" style={{ top: `${(1 - f) * 100}%` }}>
            <span className="absolute right-full mr-3 -translate-y-1/2 whitespace-nowrap">{curto(alto * f)}</span>
          </div>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id="area-cobrado" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--barra-cobrado)" stopOpacity=".38" /><stop offset="1" stopColor="var(--barra-cobrado)" stopOpacity="0" /></linearGradient>
          </defs>
          <path d={area("cobrado")} fill="url(#area-cobrado)" />
          <path d={linha("estimado")} fill="none" stroke="var(--barra-estimado)" strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" />
          <path d={linha("cobrado")} fill="none" stroke="var(--barra-cobrado)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <ul className="absolute inset-0 flex">
          {meses.map((m, i) => (
            <li key={m.mes} tabIndex={0} className="group relative flex-1 outline-none">
              <span className="absolute inset-y-0 left-1/2 w-px bg-ring/40 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" />
              <span className="absolute left-1/2 size-2.5 -translate-1/2 rounded-full border-2 border-background" style={{ top: `${y(m.cobrado)}%`, background: "var(--barra-cobrado)" }} />
              <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2">{nomeDoMes(m.mes)}</span>
              <div className={`pointer-events-none absolute top-0 z-10 w-max rounded-xl border bg-popover p-3 text-popover-foreground opacity-0 shadow-xl transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 ${i < meses.length / 2 ? "left-[calc(50%+.75rem)]" : "right-[calc(50%+.75rem)]"}`}>
                <p className="text-muted-foreground">Até {nomeDoMes(m.mes)}, {plural(m.fechados, "fechado", "fechados")}</p>
                <p className="mt-1 text-sm">Cobrado <b className="font-semibold">{reais(m.cobrado)}</b></p>
                <p className="text-sm">Estimado <b className="font-semibold">{reais(m.estimado)}</b></p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
