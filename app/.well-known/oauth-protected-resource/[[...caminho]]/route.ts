import { getOrigin, mcpUrl } from "@/lib/oauth";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const origin = getOrigin(request.headers);
  return Response.json({
    resource: mcpUrl(origin),
    authorization_servers: [origin],
    bearer_methods_supported: ["header"],
    resource_name: "Krabbo",
  });
}
