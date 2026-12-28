"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { conta, explicar } from "@/lib/auth-client";
import { Campo } from "./campo";

export function FormularioDeConta({ modo, volta }: { modo: "entrar" | "criar"; volta?: string }) {
  const criar = modo === "criar";
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const [name, email, password] = ["nome", "email", "senha"].map((n) => String(d.get(n) ?? "").trim());
    if (criar && !name) return setErro("Diga como quer ser chamado.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErro("Confira o e-mail.");
    if (criar ? password.length < 8 : !password) return setErro(criar ? "A senha precisa de pelo menos 8 caracteres." : "Digite a senha.");
    setErro("");
    setEnviando(true);
    const senha = String(d.get("senha"));
    const { error } = await (criar ? conta.signUp.email({ name, email, password: senha }) : conta.signIn.email({ email, password: senha }))
      .catch(() => ({ error: {} }));
    if (error) {
      setEnviando(false);
      return setErro(explicar(error));
    }
    // Recarrega de verdade: a volta pode terminar no endereço do Claude ou do ChatGPT.
    if (volta) return location.assign(volta);
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <form onSubmit={enviar} noValidate className="grid gap-4">
        <h1 className="text-xl font-semibold">{criar ? "Criar conta" : "Entrar"}</h1>
        {criar && <Campo rotulo="Nome" id="nome" autoComplete="name" maxLength={60} autoFocus />}
        <Campo rotulo="E-mail" id="email" type="email" autoComplete="email" maxLength={120} autoFocus={!criar} />
        <Campo rotulo={criar ? "Senha, com 8 caracteres ou mais" : "Senha"} id="senha" type="password" autoComplete={criar ? "new-password" : "current-password"} maxLength={128} />
        {erro && <p role="alert" className="text-sm font-medium">{erro}</p>}
        <Button type="submit" className="mt-1 h-11 md:h-11" disabled={enviando}>{criar ? "Criar conta" : "Entrar"}</Button>
      </form>
      <p className="text-sm text-muted-foreground">
        {criar ? "Já tem conta? " : "Ainda não tem conta? "}
        <Link href={(criar ? "/entrar" : "/criar-conta") + (volta ? `?volta=${encodeURIComponent(volta)}` : "")} className="font-medium text-foreground underline underline-offset-4">{criar ? "Entrar" : "Criar conta"}</Link>
      </p>
    </>
  );
}
