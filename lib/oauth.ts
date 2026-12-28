import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt, lt, notExists } from "drizzle-orm";
import { db, schema } from "@/db";
import { ehUuid } from "@/lib/dados";

const { oauthClient, oauthCode, oauthToken, user } = schema;

// Servidor OAuth 2.1 mínimo para o MCP: cadastro dinâmico do aplicativo, código com PKCE (S256) e
// refresh token que troca a cada uso. Só aceita os endereços de retorno do Claude, do ChatGPT e do próprio computador.

const CODE_TTL_MS = 5 * 60 * 1000;
export const ACCESS_TTL_S = 60 * 60;
const REFRESH_TTL_MS = 180 * 24 * 60 * 60 * 1000;

const HOSTED_CALLBACKS = [
  "https://claude.ai/api/mcp/auth_callback",
  "https://claude.com/api/mcp/auth_callback",
];

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const newSecret = (prefix: string) => `${prefix}_${randomBytes(32).toString("base64url")}`;

export function getOrigin(headers: Headers) {
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "localhost:3000";
  const local = /^(localhost|127\.0\.0\.1)(:|$)/.test(host);
  const proto = headers.get("x-forwarded-proto")?.split(",")[0] ?? (local ? "http" : "https");
  return `${proto}://${host}`;
}

export const mcpUrl = (origin: string) => `${origin}/api/mcp`;

// O ChatGPT dá um caminho próprio a cada conector.
const CHATGPT_CALLBACK =
  /^https:\/\/chatgpt\.com\/(connector_platform_oauth_redirect|connector\/oauth\/[\w-]{1,100})$/;

function loopback(uri: string) {
  try {
    const url = new URL(uri);
    const isLocal = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.protocol === "http:" && isLocal ? url : null;
  } catch {
    return null;
  }
}

export function isAllowedRedirect(uri: string) {
  return HOSTED_CALLBACKS.includes(uri) || CHATGPT_CALLBACK.test(uri) || loopback(uri) !== null;
}

// Igual ao cadastrado, menos a porta no computador: o Claude Code usa uma diferente a cada vez (RFC 8252).
function redirectMatches(registered: string, requested: string) {
  if (registered === requested) return true;
  const a = loopback(registered);
  const b = loopback(requested);
  return !!a && !!b && a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search;
}

export async function registerClient(name: string, redirectUris: string[]) {
  const banco = await db();
  // O cadastro é público: os abandonados saem conforme chegam novos.
  await banco.delete(oauthClient).where(and(
    lt(oauthClient.createdAt, new Date(Date.now() - 24 * 60 * 60 * 1000)),
    notExists(banco.select().from(oauthToken).where(eq(oauthToken.clientId, oauthClient.id))),
    notExists(banco.select().from(oauthCode).where(eq(oauthCode.clientId, oauthClient.id))),
  ));
  const [novo] = await banco.insert(oauthClient).values({ name, redirectUris }).returning();
  return novo;
}

export type AuthorizeRequest = {
  clientId: string;
  clientName: string;
  redirectUri: string;
  codeChallenge: string;
  resource: string;
  state: string | null;
};

// Aplicativo ou retorno inválido vira aviso na tela, nunca redirecionamento: senão a página
// serviria para levar gente a qualquer endereço.
export async function parseAuthorizeRequest(
  params: Record<string, string | string[] | undefined>,
  origin: string,
): Promise<{ request: AuthorizeRequest } | { error: string }> {
  const get = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : null);

  const clientId = get("client_id");
  const redirectUri = get("redirect_uri");
  const [client] = clientId && ehUuid(clientId) ? await (await db()).select().from(oauthClient).where(eq(oauthClient.id, clientId)) : [];
  if (!client) return { error: "Aplicativo não reconhecido. Remova o conector e adicione de novo." };
  if (
    !redirectUri ||
    !isAllowedRedirect(redirectUri) ||
    !client.redirectUris.some((uri) => redirectMatches(uri, redirectUri))
  ) {
    return { error: "O endereço de retorno não confere com o cadastrado pelo aplicativo." };
  }
  const codeChallenge = get("code_challenge");
  if (
    get("response_type") !== "code" ||
    get("code_challenge_method") !== "S256" ||
    !codeChallenge ||
    !/^[A-Za-z0-9_-]{43}$/.test(codeChallenge)
  ) {
    return { error: "Pedido de conexão inválido. Tente conectar de novo." };
  }
  const resource = get("resource") ?? mcpUrl(origin);
  if (resource.replace(/\/$/, "") !== mcpUrl(origin)) {
    return { error: "Esse pedido de conexão é para outro endereço." };
  }
  return {
    request: {
      clientId: client.id,
      clientName: client.name,
      redirectUri,
      codeChallenge,
      resource: mcpUrl(origin),
      state: get("state"),
    },
  };
}

export async function issueCode(userId: string, request: AuthorizeRequest) {
  const code = newSecret("kb_code");
  const banco = await db();
  await banco.delete(oauthCode).where(lt(oauthCode.expiresAt, new Date()));
  await banco.insert(oauthCode).values({
    codeHash: sha256(code),
    userId,
    clientId: request.clientId,
    redirectUri: request.redirectUri,
    codeChallenge: request.codeChallenge,
    resource: request.resource,
    expiresAt: new Date(Date.now() + CODE_TTL_MS),
  });
  return code;
}

function freshTokens() {
  const access = newSecret("kb_at");
  const refresh = newSecret("kb_rt");
  return {
    access,
    refresh,
    row: {
      accessHash: sha256(access),
      refreshHash: sha256(refresh),
      accessExpiresAt: new Date(Date.now() + ACCESS_TTL_S * 1000),
      refreshExpiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  };
}

export async function exchangeCode(input: {
  code: string;
  clientId: string;
  redirectUri: string;
  codeVerifier: string;
}) {
  // Apagar e ler na mesma instrução: o código vale uma vez só, mesmo com dois pedidos juntos.
  const [row] = await (await db()).delete(oauthCode).where(eq(oauthCode.codeHash, sha256(input.code))).returning();
  if (!row) return null;

  const challenge = createHash("sha256").update(input.codeVerifier).digest("base64url");
  const pkceOk =
    challenge.length === row.codeChallenge.length &&
    timingSafeEqual(Buffer.from(challenge), Buffer.from(row.codeChallenge));
  if (
    !pkceOk ||
    row.expiresAt < new Date() ||
    row.clientId !== input.clientId ||
    row.redirectUri !== input.redirectUri
  ) {
    return null;
  }

  const tokens = freshTokens();
  await (await db()).insert(oauthToken).values({ ...tokens.row, userId: row.userId, clientId: row.clientId, resource: row.resource });
  return tokens;
}

export async function refreshTokens(refreshToken: string, clientId: string) {
  if (!ehUuid(clientId)) return null;
  const tokens = freshTokens();
  const trocados = await (await db()).update(oauthToken).set(tokens.row).where(and(
    eq(oauthToken.refreshHash, sha256(refreshToken)), eq(oauthToken.clientId, clientId), gt(oauthToken.refreshExpiresAt, new Date()),
  )).returning({ id: oauthToken.id });
  return trocados.length === 1 ? tokens : null;
}

export async function authenticateBearer(headers: Headers) {
  const token = headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return null;
  const [linha] = await (await db()).update(oauthToken).set({ lastUsedAt: new Date() }).where(and(
    eq(oauthToken.accessHash, sha256(token)), gt(oauthToken.accessExpiresAt, new Date()), eq(oauthToken.resource, mcpUrl(getOrigin(headers))),
  )).returning({ userId: oauthToken.userId });
  if (!linha) return null;
  const [pessoa] = await (await db()).select({ id: user.id, name: user.name }).from(user).where(eq(user.id, linha.userId));
  return pessoa ?? null;
}

export async function getConnections(userId: string) {
  return (await db()).select({ id: oauthToken.id, nome: oauthClient.name, usadoEm: oauthToken.lastUsedAt }).from(oauthToken)
    .innerJoin(oauthClient, eq(oauthClient.id, oauthToken.clientId))
    .where(and(eq(oauthToken.userId, userId), gt(oauthToken.refreshExpiresAt, new Date()))).orderBy(desc(oauthToken.createdAt));
}

export async function revokeConnection(userId: string, id: string) {
  if (ehUuid(id)) await (await db()).delete(oauthToken).where(and(eq(oauthToken.id, id), eq(oauthToken.userId, userId)));
}
