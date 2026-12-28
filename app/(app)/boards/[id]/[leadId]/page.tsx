import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PaginaDoLead } from "@/components/app/pagina-do-lead";
import { buscarAjustes, buscarLead, buscarLeads, buscarQuadros, exigirQuadro, exigirUsuario } from "@/lib/dados";
import { hojeEmSaoPaulo } from "@/lib/leads";
import { enviosPorDia } from "@/lib/numeros";

type Props = { params: Promise<{ id: string; leadId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await buscarLead((await exigirUsuario()).id, (await params).leadId))?.nome ?? "Lead" };
}

export default async function Pagina({ params }: Props) {
  const { id, leadId } = await params;
  const usuario = await exigirUsuario();
  const quadro = await exigirQuadro(usuario.id, id);
  const [lead, quadros, ajustes, todos] = await Promise.all([buscarLead(usuario.id, leadId), buscarQuadros(usuario.id), buscarAjustes(usuario.id), buscarLeads(usuario.id)]);
  if (!lead || lead.quadroId !== quadro.id) notFound();
  const hoje = hojeEmSaoPaulo();
  return <PaginaDoLead key={lead.id} lead={lead} quadro={quadro} quadros={quadros} manutencao={ajustes.manutencao} hoje={hoje} noLimite={enviosPorDia(todos, hoje, 1)[0].envios >= ajustes.limiteDia} />;
}
