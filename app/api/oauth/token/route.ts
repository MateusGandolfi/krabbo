import { ACCESS_TTL_S, exchangeCode, getOrigin, mcpUrl, refreshTokens } from "@/lib/oauth";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function fail(error: string) {
  return Response.json({ error }, { status: 400, headers: NO_STORE });
}

export async function POST(request: Request) {
  const form = new URLSearchParams(await request.text());
  const get = (key: string) => form.get(key) ?? "";

  const resource = form.get("resource");
  if (resource && resource.replace(/\/$/, "") !== mcpUrl(getOrigin(request.headers))) {
    return fail("invalid_target");
  }

  const grant = get("grant_type");
  if (grant !== "authorization_code" && grant !== "refresh_token") {
    return fail("unsupported_grant_type");
  }

  const tokens =
    grant === "authorization_code"
      ? await exchangeCode({
          code: get("code"),
          clientId: get("client_id"),
          redirectUri: get("redirect_uri"),
          codeVerifier: get("code_verifier"),
        })
      : await refreshTokens(get("refresh_token"), get("client_id"));
  if (!tokens) return fail("invalid_grant");

  return Response.json(
    {
      access_token: tokens.access,
      refresh_token: tokens.refresh,
      token_type: "Bearer",
      expires_in: ACCESS_TTL_S,
    },
    { headers: NO_STORE },
  );
}
