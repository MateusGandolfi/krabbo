import { z } from "zod";

// As regras do funil. Puro: serve à tela, ao servidor e aos testes.

export const ETAPAS = [
  { id: "enviar", nome: "Para enviar" },
  { id: "enviado", nome: "Enviado" },
  { id: "respondeu", nome: "Respondeu" },
  { id: "proposta", nome: "Proposta" },
  { id: "fechado", nome: "Fechado" },
  { id: "entregue", nome: "Entregue" },
] as const;

export const FORA = [
  { id: "perdido", nome: "Sem interesse agora" },
  { id: "bloqueado", nome: "Não contatar" },
] as const;

export type Etapa = (typeof ETAPAS)[number]["id"] | (typeof FORA)[number]["id"];
export const nomeDaEtapa = (id: Etapa) => [...ETAPAS, ...FORA].find((e) => e.id === id)!.nome;

const texto = (max: number) => z.string().trim().max(max);
const reais = z.number().min(0).max(10_000_000);
const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const leadSchema = z.object({
  id: z.string().regex(/^[a-zA-Z0-9-]{1,80}$/),
  nome: texto(120).min(1, "Informe o nome"),
  area: texto(60),
  foco: texto(160),
  prioridade: z.enum(["A", "B", "C"]),
  // Só dígitos, com o 55 na frente: é o que o wa.me aceita.
  whatsapp: z.string().regex(/^(\d{10,15})?$/, "Confira o número do WhatsApp"),
  telefone: texto(80),
  endereco: texto(200),
  achado: texto(1000),
  oferta: texto(1000),
  conserto: texto(500),
  confirmar: texto(1000),
  mensagem: texto(2000),
  fontes: z.array(z.url({ protocol: /^https?$/, error: "As fontes precisam ser links" })).max(10),
  preco: reais,
  minimo: reais,
  // O que foi combinado de verdade. Nulo = fechou, mas o valor ainda não foi informado.
  cobrado: reais.nullable().default(null),
  fechadoEm: dia.nullable().default(null),
  entregueEm: dia.nullable().default(null),
  nota: texto(4000),
  etapa: z.enum(["enviar", "enviado", "respondeu", "proposta", "fechado", "entregue", "perdido", "bloqueado"]),
  // Última conversa: é daqui que sai se o lead está quente ou esfriando.
  contatoEm: dia.nullable(),
  historico: z.array(z.object({ dia, texto: texto(300), envio: z.boolean().optional() })).max(500),
});
export type Lead = z.infer<typeof leadSchema>;

// O que o formulário muda. Etapa, datas e histórico só mudam pelas regras abaixo.
export const camposSchema = leadSchema.omit({ id: true, etapa: true, contatoEm: true, historico: true, fechadoEm: true, entregueEm: true });
export type Campos = z.infer<typeof camposSchema>;
export const valorSchema = reais;
export const etapaSchema = leadSchema.shape.etapa;
export const ajustesSchema = z.object({ limiteDia: z.number().int().min(1, "O limite precisa ser de 1 a 50").max(50, "O limite precisa ser de 1 a 50"), manutencao: texto(300) });
export type Ajustes = z.infer<typeof ajustesSchema>;
export const nomeDoQuadroSchema = texto(60).min(1, "Dê um nome ao board");

export const baseSchema = z.object({
  leads: z.array(leadSchema).max(1000),
});
export type Base = z.infer<typeof baseSchema>;

export const hojeEmSaoPaulo = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());

const diasEntre = (de: string, ate: string) =>
  Math.max(0, Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000));

// Quantos dias sem conversa até valer um retorno. Quem respondeu espera menos.
const RETORNO: Partial<Record<Etapa, number>> = { enviado: 3, respondeu: 1, proposta: 2 };
const ESFRIA_EM = 10;

export function calorDe(lead: Lead, hoje: string) {
  const prazo = RETORNO[lead.etapa];
  if (!prazo || !lead.contatoEm) return null;
  const dias = diasEntre(lead.contatoEm, hoje);
  return { dias, retornar: dias >= prazo, calor: Math.max(0, 1 - dias / ESFRIA_EM) };
}

// Os exemplos têm datas fixas. Aqui elas andam juntas até a mais nova cair em hoje.
export function trazerParaHoje(leads: Lead[], hoje: string): Lead[] {
  const dias = leads.flatMap((l) => [l.contatoEm, ...l.historico.map((h) => h.dia)]).filter((d) => d !== null);
  if (!dias.length) return leads;
  const salto = Date.parse(hoje) - Math.max(...dias.map((d) => Date.parse(d)));
  const andar = <T extends string | null>(d: T) => (d && new Date(Date.parse(d) + salto).toISOString().slice(0, 10)) as T;
  return leads.map((l) => ({ ...l, contatoEm: andar(l.contatoEm), fechadoEm: andar(l.fechadoEm), entregueEm: andar(l.entregueEm), historico: l.historico.map((h) => ({ ...h, dia: andar(h.dia) })) }));
}

export const enviosEm = (leads: Lead[], dia: string) =>
  leads.reduce((n, l) => n + l.historico.filter((h) => h.envio && h.dia === dia).length, 0);

export const foiFechado = (etapa: Etapa) => etapa === "fechado" || etapa === "entregue";

export function mover(lead: Lead, etapa: Etapa, hoje: string): Lead {
  if (lead.etapa === etapa) return lead;
  const enviou = lead.etapa === "enviar" && etapa === "enviado";
  const fechou = foiFechado(etapa);
  return {
    ...lead,
    etapa,
    // Voltar para antes do fechamento desfaz o valor cobrado, senão ele ficaria somando no painel.
    cobrado: fechou ? lead.cobrado : null,
    fechadoEm: fechou ? (lead.fechadoEm ?? hoje) : null,
    entregueEm: etapa === "entregue" ? hoje : null,
    contatoEm: RETORNO[etapa] ? hoje : etapa === "enviar" ? null : lead.contatoEm,
    historico: [
      ...lead.historico,
      {
        dia: hoje,
        texto: enviou ? "Primeira mensagem enviada" : `Foi para ${nomeDaEtapa(etapa)}`,
        ...(enviou && { envio: true }),
      },
    ],
  };
}

export const registrarContato = (lead: Lead, texto: string, hoje: string): Lead => ({
  ...lead,
  contatoEm: hoje,
  historico: [...lead.historico, { dia: hoje, texto }],
});

export const somaDe = (leads: Lead[], etapa: Etapa) =>
  leads.reduce((soma, l) => soma + (l.etapa === etapa ? l.preco : 0), 0);

export const podeEnviar = (lead: Lead) => lead.etapa !== "bloqueado" && lead.whatsapp !== "";

export const linkDoWhatsApp = (lead: Lead) =>
  `https://wa.me/${lead.whatsapp}?text=${encodeURIComponent(lead.mensagem)}`;

// Aceita "(17) 99999-0000" e devolve com o 55. Quem já tem o código fica como está.
export function normalizarWhatsApp(valor: string) {
  const digitos = valor.replace(/\D/g, "").replace(/^0+/, "");
  return digitos.length === 10 || digitos.length === 11 ? `55${digitos}` : digitos;
}

export const leadVazio: Lead = {
  id: "novo", nome: "", area: "", foco: "", prioridade: "B", whatsapp: "", telefone: "", endereco: "",
  achado: "", oferta: "", conserto: "", confirmar: "", mensagem: "", fontes: [], preco: 0, minimo: 0, cobrado: null, fechadoEm: null, entregueEm: null,
  nota: "", etapa: "enviar", contatoEm: null, historico: [],
};
