import "server-only";
import { and, asc, count, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { db, schema } from "@/db";
import { auth } from "./auth";
import type { Ajustes, Lead } from "./leads";

const { ajustes, lead, quadro } = schema;

export type LeadNoQuadro = Lead & { quadroId: string };
export type Quadro = { id: string; nome: string };

export const usuarioAtual = cache(async () => {
  // Antes de abrir o banco: assim o `next build` para aqui e nunca encosta nele.
  const cabecalhos = await headers();
  return (await (await auth()).api.getSession({ headers: cabecalhos }))?.user ?? null;
});

// Toda página e toda action começa por aqui. As consultas abaixo só enxergam o que é dessa pessoa.
export async function exigirUsuario() {
  return (await usuarioAtual()) ?? redirect("/entrar");
}

export const ehUuid = (id: string) => z.uuid().safeParse(id).success;

const paraLead = ({ usuarioId: _u, criadoEm: _c, ...linha }: typeof lead.$inferSelect): LeadNoQuadro => linha;

export async function buscarLeads(usuarioId: string, quadroId?: string) {
  const linhas = await (await db()).select().from(lead)
    .where(and(eq(lead.usuarioId, usuarioId), quadroId ? eq(lead.quadroId, quadroId) : undefined)).orderBy(asc(lead.criadoEm), asc(lead.nome));
  return linhas.map(paraLead);
}

export async function buscarLead(usuarioId: string, id: string) {
  if (!ehUuid(id)) return null;
  const [linha] = await (await db()).select().from(lead).where(and(eq(lead.usuarioId, usuarioId), eq(lead.id, id)));
  return linha ? paraLead(linha) : null;
}

export const buscarQuadros = cache(async (usuarioId: string) =>
  (await db()).select({ id: quadro.id, nome: quadro.nome, leads: count(lead.id) }).from(quadro)
    .leftJoin(lead, eq(lead.quadroId, quadro.id)).where(eq(quadro.usuarioId, usuarioId))
    .groupBy(quadro.id).orderBy(asc(quadro.criadoEm)));

export async function exigirQuadro(usuarioId: string, id: string) {
  return (await buscarQuadros(usuarioId)).find((q) => q.id === id) ?? notFound();
}

export async function buscarAjustes(usuarioId: string): Promise<Ajustes> {
  const [linha] = await (await db()).select().from(ajustes).where(eq(ajustes.usuarioId, usuarioId));
  return { limiteDia: linha?.limiteDia ?? 5, manutencao: linha?.manutencao ?? "" };
}
