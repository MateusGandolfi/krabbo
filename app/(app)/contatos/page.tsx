import type { Metadata } from "next";
import { TabelaDeContatos } from "@/components/app/tabela-de-contatos";
import { buscarLeads, buscarQuadros, exigirUsuario } from "@/lib/dados";
import { hojeEmSaoPaulo } from "@/lib/leads";

export const metadata: Metadata = { title: "Contatos" };

export default async function Pagina() {
  const usuario = await exigirUsuario();
  const [leads, quadros] = await Promise.all([buscarLeads(usuario.id), buscarQuadros(usuario.id)]);
  return <TabelaDeContatos leads={leads} quadros={Object.fromEntries(quadros.map((q) => [q.id, q.nome]))} hoje={hojeEmSaoPaulo()} />;
}
