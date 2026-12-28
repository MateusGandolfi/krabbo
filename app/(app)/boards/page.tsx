import type { Metadata } from "next";
import { ListaDeQuadros } from "@/components/app/lista-de-quadros";
import { buscarLeads, buscarQuadros, exigirUsuario } from "@/lib/dados";
import { calorDe, foiFechado, hojeEmSaoPaulo, somaDe } from "@/lib/leads";

export const metadata: Metadata = { title: "Boards" };

export default async function Pagina() {
  const usuario = await exigirUsuario();
  const [quadros, leads] = await Promise.all([buscarQuadros(usuario.id), buscarLeads(usuario.id)]);
  const hoje = hojeEmSaoPaulo();
  return <ListaDeQuadros quadros={quadros.map((q) => {
    const meus = leads.filter((l) => l.quadroId === q.id);
    return { ...q, retornar: meus.filter((l) => calorDe(l, hoje)?.retornar).length, proposta: somaDe(meus, "proposta"), fechados: meus.filter((l) => foiFechado(l.etapa)).length };
  })} />;
}
