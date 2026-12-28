import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";

async function criar() {
  const banco = await db();
  return betterAuth({
    appName: "Krabbo",
    database: drizzleAdapter(banco, { provider: "pg", schema }),
    trustedOrigins: process.env.VERCEL ? [] : ["http://127.0.0.1:3100", "http://localhost:3100"],
    user: { deleteUser: { enabled: true } },
    emailAndPassword: { enabled: true, minPasswordLength: 8 },
    // Guardado no banco: na Vercel cada instância teria a própria contagem.
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: {
        "/sign-in/email": { window: 60, max: 8 },
        "/sign-up/email": { window: 3600, max: 10 },
        "/change-password": { window: 60, max: 5 },
        "/delete-user": { window: 60, max: 5 },
        "/get-session": false,
      },
    },
    databaseHooks: {
      user: { create: { after: async (novo) => { await banco.insert(schema.quadro).values({ usuarioId: novo.id, nome: "Meus leads" }); } } },
    },
    plugins: [nextCookies()],
  });
}

let instancia: ReturnType<typeof criar> | undefined;
export const auth = () => (instancia ??= criar().catch((erro) => { instancia = undefined; throw erro; }));
