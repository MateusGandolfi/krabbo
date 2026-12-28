import { bigint, boolean, date, index, integer, jsonb, numeric, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { Lead } from "../lib/leads.ts";

const quando = (nome: string) => timestamp(nome, { withTimezone: true });
const texto = (nome: string) => text(nome).notNull().default("");

// Login (nomes e campos que o Better Auth espera).
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: quando("created_at").notNull().defaultNow(),
  updatedAt: quando("updated_at").notNull().defaultNow(),
});
const doUsuario = (nome: string) => text(nome).notNull().references(() => user.id, { onDelete: "cascade" });

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: quando("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: quando("created_at").notNull().defaultNow(),
  updatedAt: quando("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: doUsuario("user_id"),
}, (t) => [index().on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: doUsuario("user_id"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: quando("access_token_expires_at"),
  refreshTokenExpiresAt: quando("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: quando("created_at").notNull().defaultNow(),
  updatedAt: quando("updated_at").notNull().defaultNow(),
}, (t) => [index().on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: quando("expires_at").notNull(),
  createdAt: quando("created_at").notNull().defaultNow(),
  updatedAt: quando("updated_at").notNull().defaultNow(),
}, (t) => [index().on(t.identifier)]);

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// O funil.
export const ajustes = pgTable("ajustes", {
  usuarioId: doUsuario("usuario_id").primaryKey(),
  limiteDia: integer("limite_dia").notNull().default(5),
  manutencao: texto("manutencao"),
});

export const quadro = pgTable("quadro", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: doUsuario("usuario_id"),
  nome: text("nome").notNull(),
  criadoEm: quando("criado_em").notNull().defaultNow(),
}, (t) => [index().on(t.usuarioId)]);

export const lead = pgTable("lead", {
  id: uuid("id").primaryKey().defaultRandom(),
  usuarioId: doUsuario("usuario_id"),
  quadroId: uuid("quadro_id").notNull().references(() => quadro.id, { onDelete: "cascade" }),
  nome: text("nome").notNull(),
  area: texto("area"),
  foco: texto("foco"),
  prioridade: text("prioridade").$type<Lead["prioridade"]>().notNull().default("B"),
  whatsapp: texto("whatsapp"),
  telefone: texto("telefone"),
  endereco: texto("endereco"),
  achado: texto("achado"),
  oferta: texto("oferta"),
  conserto: texto("conserto"),
  confirmar: texto("confirmar"),
  mensagem: texto("mensagem"),
  fontes: jsonb("fontes").$type<string[]>().notNull().default([]),
  preco: numeric("preco", { precision: 12, scale: 2, mode: "number" }).notNull().default(0),
  minimo: numeric("minimo", { precision: 12, scale: 2, mode: "number" }).notNull().default(0),
  cobrado: numeric("cobrado", { precision: 12, scale: 2, mode: "number" }),
  nota: texto("nota"),
  etapa: text("etapa").$type<Lead["etapa"]>().notNull().default("enviar"),
  contatoEm: date("contato_em", { mode: "string" }),
  fechadoEm: date("fechado_em", { mode: "string" }),
  entregueEm: date("entregue_em", { mode: "string" }),
  historico: jsonb("historico").$type<Lead["historico"]>().notNull().default([]),
  criadoEm: quando("criado_em").notNull().defaultNow(),
}, (t) => [index().on(t.usuarioId), index().on(t.quadroId)]);

// Conexões do Claude e do ChatGPT. Só o hash dos códigos e tokens fica guardado.
export const oauthClient = pgTable("oauth_client", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  redirectUris: jsonb("redirect_uris").$type<string[]>().notNull(),
  createdAt: quando("created_at").notNull().defaultNow(),
});
const doApp = () => uuid("client_id").notNull().references(() => oauthClient.id, { onDelete: "cascade" });

export const oauthCode = pgTable("oauth_code", {
  codeHash: text("code_hash").primaryKey(),
  userId: doUsuario("user_id"),
  clientId: doApp(),
  redirectUri: text("redirect_uri").notNull(),
  codeChallenge: text("code_challenge").notNull(),
  resource: text("resource").notNull(),
  expiresAt: quando("expires_at").notNull(),
});

export const oauthToken = pgTable("oauth_token", {
  id: uuid("id").primaryKey().defaultRandom(),
  accessHash: text("access_hash").notNull().unique(),
  refreshHash: text("refresh_hash").notNull().unique(),
  userId: doUsuario("user_id"),
  clientId: doApp(),
  resource: text("resource").notNull(),
  accessExpiresAt: quando("access_expires_at").notNull(),
  refreshExpiresAt: quando("refresh_expires_at").notNull(),
  createdAt: quando("created_at").notNull().defaultNow(),
  lastUsedAt: quando("last_used_at"),
}, (t) => [index().on(t.userId)]);
