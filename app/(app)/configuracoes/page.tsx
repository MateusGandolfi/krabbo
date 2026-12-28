import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { Configuracoes } from "@/components/app/configuracoes";
import { Topo } from "@/components/app/topo";
import { getConnections, getOrigin, mcpUrl } from "@/lib/oauth";
import { buscarAjustes, buscarQuadros, exigirUsuario } from "@/lib/dados";

export const metadata: Metadata = { title: "Configurações" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const usuario = await exigirUsuario();
  const [ajustes, quadros, { aba }, conexoes, cabecalhos, biscoitos] = await Promise.all([buscarAjustes(usuario.id), buscarQuadros(usuario.id), searchParams, getConnections(usuario.id), headers(), cookies()]);
  return (
    <>
      <Topo atual="Configurações" />
      <Configuracoes claro={biscoitos.get("tema")?.value === "claro"} abaInicial={aba === "dados" || aba === "conectar" ? aba : "conta"} usuario={{ nome: usuario.name, email: usuario.email }} ajustes={ajustes} quadros={quadros} endereco={mcpUrl(getOrigin(cabecalhos))} conexoes={conexoes} />
    </>
  );
}
