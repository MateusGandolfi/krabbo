import { buscarLeads, usuarioAtual } from "@/lib/dados";
import { hojeEmSaoPaulo } from "@/lib/leads";

export async function GET() {
  const usuario = await usuarioAtual();
  if (!usuario) return new Response("Entre na sua conta.", { status: 401 });
  const leads = (await buscarLeads(usuario.id)).map(({ quadroId: _, ...l }) => l);
  return new Response(JSON.stringify({ leads }, null, 2), {
    headers: { "content-type": "application/json", "cache-control": "no-store", "content-disposition": `attachment; filename="krabbo-${hojeEmSaoPaulo()}.json"` },
  });
}
