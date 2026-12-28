"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { exigirUsuario } from "@/lib/dados";
import { getOrigin, issueCode, parseAuthorizeRequest } from "@/lib/oauth";

export async function responderConexao(formulario: FormData) {
  const usuario = await exigirUsuario();
  // O pedido é conferido de novo: não vale o que a página mostrou.
  const pedido = await parseAuthorizeRequest(Object.fromEntries(new URLSearchParams(String(formulario.get("query")))), getOrigin(await headers()));
  if ("error" in pedido) redirect("/configuracoes?aba=conectar");

  const url = new URL(pedido.request.redirectUri);
  if (formulario.get("decisao") === "sim") url.searchParams.set("code", await issueCode(usuario.id, pedido.request));
  else url.searchParams.set("error", "access_denied");
  if (pedido.request.state) url.searchParams.set("state", pedido.request.state);
  redirect(url.toString());
}
