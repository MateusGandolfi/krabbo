"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { conta, explicar } from "@/lib/auth-client";
import { Campo } from "./campo";
import { CampoDeSenha } from "./campo-de-senha";
import estilo from "./cena.module.css";
import { Marca } from "./marca";
import { usePalco } from "./palco";
import { LinkComPinca, usePinca } from "./pinca";

export function FormularioDeConta({ modo, volta }: { modo: "entrar" | "criar"; volta?: string }) {
  const criar = modo === "criar";
  const ir = usePinca();
  const { reagir, espiar } = usePalco();
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  const recusar = (texto: string) => { setErro(texto); reagir("erro"); };

  async function enviar(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const [name, email, password] = ["nome", "email", "senha"].map((n) => String(d.get(n) ?? "").trim());
    if (criar && !name) return recusar("Diga como quer ser chamado.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return recusar("Confira o e-mail.");
    if (criar ? password.length < 8 : !password) return recusar(criar ? "A senha precisa de pelo menos 8 caracteres." : "Digite a senha.");
    setErro("");
    setEnviando(true);
    const senha = String(d.get("senha"));
    const { error } = await (criar ? conta.signUp.email({ name, email, password: senha }) : conta.signIn.email({ email, password: senha }))
      .catch(() => ({ error: {} }));
    if (error) {
      setEnviando(false);
      return recusar(explicar(error));
    }
    // O botão segue ocupado e o caranguejo comemora até a próxima tela abrir.
    reagir("sucesso");
    await new Promise((pronto) => setTimeout(pronto, 350));
    // Recarrega de verdade: a volta pode terminar no endereço do Claude ou do ChatGPT.
    if (volta) return location.assign(volta);
    await ir("/", { atualizar: true });
    setEnviando(false);
  }

  return (
    <div className={`grid gap-6 ${estilo.sobe}`}>
      <div>
        <p className="mb-5 flex items-center gap-2.5 text-lg font-bold tracking-tight"><Marca className="size-8" /> Krabbo</p>
        <h1 className="text-3xl font-semibold tracking-tight">{criar ? "Criar conta" : "Entrar"}</h1>
        <p className="mt-1.5 text-muted-foreground">{criar ? "Leva menos de um minuto." : "Bom ter você de volta."}</p>
      </div>
      <form onSubmit={enviar} noValidate className="grid gap-4">
        {criar && <Campo rotulo="Nome" id="nome" autoComplete="name" maxLength={60} className="[&_input]:h-11" />}
        <Campo rotulo="E-mail" id="email" type="email" autoComplete="email" maxLength={120} autoCapitalize="none" className="[&_input]:h-11" />
        <CampoDeSenha rotulo={criar ? "Senha, com 8 caracteres ou mais" : "Senha"} id="senha" className="h-11 md:h-11" autoComplete={criar ? "new-password" : "current-password"} aoMostrar={espiar} />
        {erro && <p role="alert" className="text-sm font-medium">{erro}</p>}
        <Button type="submit" className="mt-1 h-11 md:h-11" disabled={enviando}>{enviando ? (criar ? "Criando..." : "Entrando...") : criar ? "Criar conta" : "Entrar"}</Button>
      </form>
      <p className="text-sm text-muted-foreground">
        {criar ? "Já tem conta? " : "Ainda não tem conta? "}
        <LinkComPinca href={(criar ? "/entrar" : "/criar-conta") + (volta ? `?volta=${encodeURIComponent(volta)}` : "")} className="font-medium text-foreground underline underline-offset-4">{criar ? "Entrar" : "Criar conta"}</LinkComPinca>
      </p>
    </div>
  );
}
