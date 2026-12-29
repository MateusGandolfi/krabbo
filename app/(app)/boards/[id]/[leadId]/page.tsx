import { notFound, redirect } from "next/navigation";
import { buscarLead, exigirUsuario } from "@/lib/dados";

// O lead abre num modal sobre o board. Este endereço fica para os links antigos.
export default async function Pagina({ params }: { params: Promise<{ id: string; leadId: string }> }) {
  const lead = await buscarLead((await exigirUsuario()).id, (await params).leadId);
  if (!lead) notFound();
  redirect(`/boards/${lead.quadroId}?lead=${lead.id}`);
}
