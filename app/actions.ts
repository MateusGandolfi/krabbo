"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import exemplo from "@/data/exemplo.json";
import { db, schema } from "@/db";
import { buscarLeads, buscarQuadros, ehUuid, exigirUsuario } from "@/lib/dados";
import { ajustesSchema, baseSchema, hojeEmSaoPaulo, leadSchema, nomeDoQuadroSchema, trazerParaHoje, type Ajustes, type Campos, type Etapa, type Lead } from "@/lib/leads";
import * as mudancas from "@/lib/mudancas";
import { meuQuadro, mudar, Recusa } from "@/lib/mudancas";
import { revokeConnection } from "@/lib/oauth";

export type Resultado = { ok: true; id?: string; quantos?: number } | { ok: false; erro: string };

const { ajustes, lead, quadro } = schema;

async function tentar(trabalho: (usuarioId: string) => Promise<Omit<Extract<Resultado, { ok: true }>, "ok"> | void>): Promise<Resultado> {
  try {
    const { id } = await exigirUsuario();
    const extra = await trabalho(id);
    revalidatePath("/", "layout");
    return { ok: true, ...extra };
  } catch (erro) {
    unstable_rethrow(erro);
    if (erro instanceof Recusa) return { ok: false, erro: erro.message };
    if (erro instanceof z.ZodError) return { ok: false, erro: erro.issues[0].message };
    console.error("[krabbo]", erro);
    return { ok: false, erro: "Não consegui salvar. Tente de novo." };
  }
}

export async function criarLead(quadroId: string, campos: Campos) {
  return tentar((u) => mudancas.criar(u, quadroId, campos));
}
export async function editarLead(id: string, campos: Campos) {
  return tentar((u) => mudancas.editar(u, id, campos));
}
export async function moverLead(id: string, etapa: Etapa) {
  return tentar((u) => mudancas.levar(u, id, etapa));
}
export async function informarCobrado(id: string, valor: number) {
  return tentar((u) => mudancas.cobrar(u, id, valor));
}
export async function registrarConversa(id: string, texto: string) {
  return tentar((u) => mudancas.conversar(u, id, texto));
}
export async function anotar(id: string, textos: { mensagem: string; nota: string }) {
  return tentar((u) => mudar(u, id, () => ({ mensagem: textos.mensagem, nota: textos.nota })));
}
export async function desconectar(id: string) {
  return tentar((u) => revokeConnection(u, id));
}
// O "Desfazer": devolve o lead como estava antes da última mudança.
export async function restaurar(anterior: Lead) {
  return tentar((u) => mudar(u, anterior.id, () => leadSchema.parse(anterior)));
}
export async function trocarDeQuadro(id: string, quadroId: string) {
  return tentar(async (usuarioId) => {
    await meuQuadro(usuarioId, quadroId);
    if (!ehUuid(id)) throw new Recusa("Esse lead não existe mais.");
    await (await db()).update(lead).set({ quadroId }).where(and(eq(lead.id, id), eq(lead.usuarioId, usuarioId)));
  });
}
export async function excluirLead(id: string) {
  return tentar(async (usuarioId) => {
    if (ehUuid(id)) await (await db()).delete(lead).where(and(eq(lead.id, id), eq(lead.usuarioId, usuarioId)));
  });
}

export async function criarQuadro(nome: string) {
  return tentar(async (usuarioId) => {
    if ((await buscarQuadros(usuarioId)).length >= 30) throw new Recusa("Você chegou ao limite de 30 boards.");
    const [novo] = await (await db()).insert(quadro).values({ usuarioId, nome: nomeDoQuadroSchema.parse(nome) }).returning({ id: quadro.id });
    return { id: novo.id };
  });
}
export async function renomearQuadro(id: string, nome: string) {
  return tentar(async (usuarioId) => {
    await meuQuadro(usuarioId, id);
    await (await db()).update(quadro).set({ nome: nomeDoQuadroSchema.parse(nome) }).where(and(eq(quadro.id, id), eq(quadro.usuarioId, usuarioId)));
  });
}
export async function excluirQuadro(id: string) {
  return tentar(async (usuarioId) => {
    await meuQuadro(usuarioId, id);
    await (await db()).delete(quadro).where(and(eq(quadro.id, id), eq(quadro.usuarioId, usuarioId)));
  });
}

export async function salvarAjustes(novos: Ajustes) {
  return tentar(async (usuarioId) => {
    const dados = ajustesSchema.parse(novos);
    await (await db()).insert(ajustes).values({ usuarioId, ...dados }).onConflictDoUpdate({ target: ajustes.usuarioId, set: dados });
  });
}

// Importar o mesmo arquivo duas vezes não duplica: vale o nome com o WhatsApp.
export async function importarLeads(quadroId: string, conteudo: string | null) {
  return tentar(async (usuarioId) => {
    await meuQuadro(usuarioId, quadroId);
    let bruto: unknown = exemplo;
    if (conteudo !== null) {
      try { bruto = JSON.parse(conteudo); } catch { throw new Recusa("Esse arquivo não é do Krabbo."); }
    }
    const lido = baseSchema.safeParse(bruto);
    if (!lido.success) throw new Recusa("Esse arquivo não é do Krabbo ou está incompleto.");
    const chave = (l: { nome: string; whatsapp: string }) => `${l.nome.toLowerCase()}|${l.whatsapp}`;
    const vistos = new Set((await buscarLeads(usuarioId)).map(chave));
    const lidos = conteudo === null ? trazerParaHoje(lido.data.leads, hojeEmSaoPaulo()) : lido.data.leads;
    const novos = lidos.filter((l) => !vistos.has(chave(l)) && vistos.add(chave(l)));
    if (novos.length) await (await db()).insert(lead).values(novos.map(({ id: _, ...l }) => ({ ...l, usuarioId, quadroId })));
    return { quantos: novos.length };
  });
}
