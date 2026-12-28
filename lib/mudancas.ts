import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { buscarLead, buscarQuadros, ehUuid } from "./dados";
import { ajustesSchema, camposSchema, etapaSchema, foiFechado, hojeEmSaoPaulo, leadSchema, mover, nomeDoQuadroSchema, registrarContato, valorSchema, type Ajustes, type Campos, type Etapa, type Lead } from "./leads";

// O que muda leads, boards e ajustes. As telas e o MCP passam por aqui, então a regra é uma só.

const { ajustes, lead, quadro } = schema;

// Erro que a pessoa pode resolver: a mensagem aparece para ela.
export class Recusa extends Error {}

export async function meuQuadro(usuarioId: string, id: string) {
  if (!(await buscarQuadros(usuarioId)).some((q) => q.id === id)) throw new Recusa("Esse board não existe mais.");
}

// Sempre parte do que está no banco, nunca do que a tela mandou.
export async function mudar(usuarioId: string, id: string, regra: (atual: Lead) => Partial<Lead>) {
  const atual = await buscarLead(usuarioId, id);
  if (!atual) throw new Recusa("Esse lead não existe mais.");
  const { id: _, ...novo } = leadSchema.parse({ ...atual, ...regra(atual) });
  await (await db()).update(lead).set(novo).where(and(eq(lead.id, id), eq(lead.usuarioId, usuarioId)));
}

export async function criar(usuarioId: string, quadroId: string, campos: Campos) {
  await meuQuadro(usuarioId, quadroId);
  const [novo] = await (await db()).insert(lead).values({ ...camposSchema.parse(campos), cobrado: null, usuarioId, quadroId }).returning({ id: lead.id });
  return { id: novo.id };
}
export const editar = (usuarioId: string, id: string, campos: Partial<Campos>) => mudar(usuarioId, id, (atual) => {
  const novos = camposSchema.parse({ ...atual, ...campos });
  return { ...novos, cobrado: foiFechado(atual.etapa) ? novos.cobrado : null };
});
export const levar = (usuarioId: string, id: string, etapa: Etapa) => mudar(usuarioId, id, (atual) => mover(atual, etapaSchema.parse(etapa), hojeEmSaoPaulo()));
export const cobrar = (usuarioId: string, id: string, valor: number) => mudar(usuarioId, id, (atual) => {
  if (!foiFechado(atual.etapa)) throw new Recusa("Só dá para informar o valor depois de fechar.");
  return { cobrado: valorSchema.parse(valor) };
});
export const conversar = (usuarioId: string, id: string, texto: string) => mudar(usuarioId, id, (atual) => registrarContato(atual, texto, hojeEmSaoPaulo()));
export async function trocarDeQuadro(usuarioId: string, id: string, quadroId: string) {
  await meuQuadro(usuarioId, quadroId);
  if (!ehUuid(id)) throw new Recusa("Esse lead não existe mais.");
  await (await db()).update(lead).set({ quadroId }).where(and(eq(lead.id, id), eq(lead.usuarioId, usuarioId)));
}

export async function criarQuadro(usuarioId: string, nome: string) {
  if ((await buscarQuadros(usuarioId)).length >= 30) throw new Recusa("Você chegou ao limite de 30 boards.");
  const [novo] = await (await db()).insert(quadro).values({ usuarioId, nome: nomeDoQuadroSchema.parse(nome) }).returning({ id: quadro.id });
  return { id: novo.id };
}
export async function renomearQuadro(usuarioId: string, id: string, nome: string) {
  await meuQuadro(usuarioId, id);
  await (await db()).update(quadro).set({ nome: nomeDoQuadroSchema.parse(nome) }).where(and(eq(quadro.id, id), eq(quadro.usuarioId, usuarioId)));
}

export async function salvarAjustes(usuarioId: string, novos: Ajustes) {
  const dados = ajustesSchema.parse(novos);
  await (await db()).insert(ajustes).values({ usuarioId, ...dados }).onConflictDoUpdate({ target: ajustes.usuarioId, set: dados });
}
