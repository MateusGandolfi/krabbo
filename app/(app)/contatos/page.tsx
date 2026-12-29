import type { Metadata } from "next";
import { TabelaDeContatos } from "@/components/app/tabela-de-contatos";
import { buscarAjustes, buscarLeads, buscarQuadros, exigirUsuario } from "@/lib/dados";
import { hojeEmSaoPaulo } from "@/lib/leads";
import { enviosPorDia } from "@/lib/numeros";

export const metadata: Metadata = { title: "Contatos" };

export default async function Pagina() {
  const usuario = await exigirUsuario();
  const [leads, quadros, ajustes] = await Promise.all([buscarLeads(usuario.id), buscarQuadros(usuario.id), buscarAjustes(usuario.id)]);
  const hoje = hojeEmSaoPaulo();
  return <TabelaDeContatos leads={leads} quadros={quadros} hoje={hoje} manutencao={ajustes.manutencao} noLimite={enviosPorDia(leads, hoje, 1)[0].envios >= ajustes.limiteDia} />;
}
