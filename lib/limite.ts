import "server-only";
import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";

// Conta no banco, numa instrução só: pedidos ao mesmo tempo não passam por cima um do outro.
export async function permitir(nome: string, cabecalhos: Headers, max: number, segundos: number) {
  const ip = cabecalhos.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const { rateLimit } = schema;
  const agora = Date.now();
  const venceu = sql`${rateLimit.lastRequest} < ${agora - segundos * 1000}`;
  const [linha] = await (await db()).insert(rateLimit).values({ id: randomUUID(), key: `${nome}|${ip}`, count: 1, lastRequest: agora })
    .onConflictDoUpdate({ target: rateLimit.key, set: {
      count: sql`case when ${venceu} then 1 else ${rateLimit.count} + 1 end`,
      lastRequest: sql`case when ${venceu} then ${agora} else ${rateLimit.lastRequest} end`,
    } }).returning({ count: rateLimit.count });
  return linha.count <= max;
}
