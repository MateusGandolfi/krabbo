import type { Metadata } from "next";
import { Quadro } from "@/components/app/quadro";
import { buscarAjustes, buscarLeads, buscarQuadros, exigirQuadro, exigirUsuario } from "@/lib/dados";
import { hojeEmSaoPaulo } from "@/lib/leads";
import { enviosPorDia } from "@/lib/numeros";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await exigirQuadro((await exigirUsuario()).id, (await params).id)).nome };
}

export default async function Pagina({ params }: Props) {
  const usuario = await exigirUsuario();
  const quadro = await exigirQuadro(usuario.id, (await params).id);
  const [todos, quadros, ajustes] = await Promise.all([buscarLeads(usuario.id), buscarQuadros(usuario.id), buscarAjustes(usuario.id)]);
  const hoje = hojeEmSaoPaulo();
  return <Quadro quadro={quadro} quadros={quadros} leads={todos.filter((l) => l.quadroId === quadro.id)} hoje={hoje} enviosHoje={enviosPorDia(todos, hoje, 1)[0].envios} limite={ajustes.limiteDia} manutencao={ajustes.manutencao} />;
}
