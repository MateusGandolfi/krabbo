import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Marca } from "@/components/app/marca";
import { Vidro } from "@/components/app/vidro";
import { Button } from "@/components/ui/button";
import { usuarioAtual } from "@/lib/dados";
import { getOrigin, parseAuthorizeRequest } from "@/lib/oauth";
import { responderConexao } from "./actions";

export const metadata: Metadata = { title: "Conectar" };

export default async function Pagina({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const query = new URLSearchParams(Object.entries(params).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : []))).toString();
  const usuario = await usuarioAtual();
  if (!usuario) redirect(`/entrar?volta=${encodeURIComponent(`/oauth/authorize?${query}`)}`);
  const pedido = await parseAuthorizeRequest(params, getOrigin(await headers()));

  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <Vidro className="grid w-full max-w-md gap-5 p-7 sm:p-10">
        <Marca className="size-12" />
        {"error" in pedido ? (
          <div><h1 className="text-xl font-semibold">Não foi possível conectar</h1><p className="mt-2 text-muted-foreground">{pedido.error}</p></div>
        ) : (
          <>
            <div>
              <h1 className="text-xl font-semibold">Conectar {pedido.request.clientName}?</h1>
              <p className="mt-1 text-sm text-muted-foreground">Você está como {usuario.name}. A resposta vai para {new URL(pedido.request.redirectUri).host}.</p>
            </div>
            <ul className="grid list-disc gap-1.5 pl-5">
              <li>Ver seus leads, boards e números</li>
              <li>Criar e editar leads e mudar etapas</li>
              <li>Não envia mensagens e não exclui nada</li>
            </ul>
            <form action={responderConexao} className="grid gap-2">
              <input type="hidden" name="query" value={query} />
              <Button type="submit" name="decisao" value="sim" className="h-11 md:h-11">Conectar</Button>
              <Button type="submit" name="decisao" value="nao" variant="ghost">Cancelar</Button>
            </form>
            <p className="text-sm text-muted-foreground">Dá para desconectar quando quiser em Configurações.</p>
          </>
        )}
      </Vidro>
    </main>
  );
}
