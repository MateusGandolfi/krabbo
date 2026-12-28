import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { criarServidor } from "@/lib/mcp/servidor";
import { authenticateBearer, getOrigin } from "@/lib/oauth";

export const maxDuration = 30;

// Sem sessão: cada pedido cria o próprio servidor e responde JSON, então nada fica na memória da Vercel.
export async function POST(request: Request) {
  const usuario = await authenticateBearer(request.headers);
  if (!usuario) {
    const dados = `${getOrigin(request.headers)}/.well-known/oauth-protected-resource/api/mcp`;
    return Response.json({ error: "invalid_token" }, { status: 401, headers: { "WWW-Authenticate": `Bearer resource_metadata="${dados}"` } });
  }
  const transporte = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await criarServidor(usuario).connect(transporte);
  return transporte.handleRequest(request);
}

export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
export const DELETE = GET;
