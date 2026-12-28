import "server-only";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

type Banco = PgDatabase<PgQueryResultHKT, typeof schema>;

// Com DATABASE_URL usa o Neon. Sem ela, no computador, um Postgres dentro da pasta data/.
async function conectar(): Promise<Banco> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { drizzle } = await import("drizzle-orm/neon-http");
    return drizzle(url, { schema }) as unknown as Banco;
  }
  if (process.env.VERCEL) throw new Error("Falta DATABASE_URL nas variáveis da Vercel.");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const banco = drizzle(process.env.KRABBO_BANCO ?? "data/postgres", { schema });
  await migrate(banco, { migrationsFolder: "db/migracoes" });
  return banco as unknown as Banco;
}

// Guardado no global: o recarregamento do `next dev` não pode abrir a mesma pasta duas vezes.
const global_ = globalThis as { krabboBanco?: Promise<Banco> };
export const db = () => (global_.krabboBanco ??= conectar().catch((erro) => { global_.krabboBanco = undefined; throw erro; }));
export { schema };
