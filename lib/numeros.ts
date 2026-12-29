import { calorDe, foiFechado, FORA, somaDe, type Lead } from "./leads.ts";

// Os números do painel, todos tirados dos leads. Puro, para testar sem banco.

export function resumir(leads: Lead[], hoje: string) {
  const nas = (...etapas: Lead["etapa"][]) => leads.filter((l) => etapas.includes(l.etapa));
  const fechados = leads.filter((l) => foiFechado(l.etapa));
  const comValor = fechados.filter((l) => l.cobrado !== null);
  const estimado = comValor.reduce((n, l) => n + l.preco, 0);
  const cobrado = comValor.reduce((n, l) => n + l.cobrado!, 0);
  return {
    // Quem saiu do funil sem nunca ter recebido mensagem não conta.
    contatados: leads.filter((l) => l.etapa !== "enviar" && (!FORA.some((f) => f.id === l.etapa) || l.contatoEm !== null || l.historico.some((h) => h.envio))).length,
    semRetorno: nas("enviado").length,
    fechados: fechados.length,
    entregues: nas("entregue").length,
    emProposta: somaDe(leads, "proposta"),
    // Só compara quem já tem o valor cobrado, senão a diferença mentiria.
    estimado, cobrado,
    diferenca: cobrado - estimado,
    faltaValor: fechados.length - comValor.length,
    porCliente: comValor.toSorted((a, b) => (b.fechadoEm ?? "").localeCompare(a.fechadoEm ?? "")).slice(0, 6),
    retornar: leads
      .flatMap((lead) => { const calor = calorDe(lead, hoje); return calor?.retornar ? [{ lead, dias: calor.dias }] : []; })
      .sort((a, b) => b.dias - a.dias),
    atividade: leads
      .flatMap((lead) => lead.historico.map((h, ordem) => ({ lead, ordem, ...h })))
      .sort((a, b) => b.dia.localeCompare(a.dia) || b.ordem - a.ordem)
      .slice(0, 8),
  };
}

export type Mes = { mes: string; estimado: number; cobrado: number; fechados: number };

// Acumulado mês a mês: o último ponto é o total que aparece no painel.
export function acumuladoPorMes(leads: Lead[], hoje: string, quantos: number): Mes[] {
  const comValor = leads.filter((l) => foiFechado(l.etapa) && l.cobrado !== null && l.fechadoEm);
  const [ano, mes] = hoje.split("-").map(Number);
  return Array.from({ length: quantos }, (_, i) => {
    const ate = new Date(Date.UTC(ano, mes - quantos + i, 1)).toISOString().slice(0, 7);
    const dentro = comValor.filter((l) => l.fechadoEm!.slice(0, 7) <= ate);
    return { mes: ate, fechados: dentro.length, estimado: dentro.reduce((n, l) => n + l.preco, 0), cobrado: dentro.reduce((n, l) => n + l.cobrado!, 0) };
  });
}

export function enviosPorDia(leads: Lead[], hoje: string, dias: number) {
  const contagem = new Map<string, number>();
  for (const l of leads) for (const h of l.historico) if (h.envio) contagem.set(h.dia, (contagem.get(h.dia) ?? 0) + 1);
  return Array.from({ length: dias }, (_, i) => {
    const dia = new Date(Date.parse(hoje) - (dias - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { dia, envios: contagem.get(dia) ?? 0 };
  });
}
