import { z } from "zod";
import { isAllowedRedirect, registerClient } from "@/lib/oauth";
import { permitir } from "@/lib/limite";

export const dynamic = "force-dynamic";

const schema = z.object({
  client_name: z.string().trim().max(80).optional(),
  redirect_uris: z.array(z.string().max(500)).min(1).max(5),
});

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "invalid_client_metadata" }, { status: 400 });
  }
  const { client_name, redirect_uris } = parsed.data;
  if (!redirect_uris.every(isAllowedRedirect)) {
    return Response.json({ error: "invalid_redirect_uri" }, { status: 400 });
  }

  if (!(await permitir("cadastro-de-conector", request.headers, 20, 3600))) {
    return Response.json({ error: "too_many_requests" }, { status: 429 });
  }

  const fallback = redirect_uris[0].startsWith("https://chatgpt.com/") ? "ChatGPT" : "Claude";
  const client = await registerClient(client_name || fallback, redirect_uris);
  return Response.json(
    {
      client_id: client.id,
      client_id_issued_at: Math.floor(client.createdAt.getTime() / 1000),
      client_name: client.name,
      redirect_uris: client.redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
