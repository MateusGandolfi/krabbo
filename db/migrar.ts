// Cria ou atualiza as tabelas do Neon: npm run db:migrar
import { drizzle } from "drizzle-orm/neon-http";
import { migrate } from "drizzle-orm/neon-http/migrator";

if (!process.env.DATABASE_URL) throw new Error("Coloque o endereço do Neon em DATABASE_URL, no .env.local.");
await migrate(drizzle(process.env.DATABASE_URL), { migrationsFolder: "db/migracoes" });
console.log("Banco pronto.");
