import type { Metadata } from "next";
import { headers } from "next/headers";
import { Configuracoes } from "@/components/app/configuracoes";
import { Topo } from "@/components/app/topo";
import { getConnections, getOrigin, mcpUrl } from "@/lib/oauth";
import { buscarAjustes, buscarQuadros, exigirUsuario } from "@/lib/dados";

export const metadata: Metadata = { title: "Configurações" };

export default async function Pagina() {
  const usuario = await exigirUsuario();
  const [ajustes, quadros, conexoes, cabecalhos] = await Promise.all([buscarAjustes(usuario.id), buscarQuadros(usuario.id), getConnections(usuario.id), headers()]);
  return (
    <>
      <Topo atual="Configurações" />
      <Configuracoes usuario={{ nome: usuario.name, email: usuario.email }} ajustes={ajustes} quadros={quadros} endereco={mcpUrl(getOrigin(cabecalhos))} conexoes={conexoes} />
    </>
  );
}
