"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { criarQuadro, renomearQuadro } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Campo } from "./campo";

export function DialogoDeQuadro({ aberto, mudar, quadro }: { aberto: boolean; mudar: (aberto: boolean) => void; quadro?: { id: string; nome: string } }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  return (
    <Dialog open={aberto} onOpenChange={(a) => { setErro(""); mudar(a); }}>
      <DialogContent>
        <DialogTitle>{quadro ? "Renomear board" : "Novo board"}</DialogTitle>
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          const nome = String(new FormData(e.currentTarget).get("nome-do-board"));
          iniciar(async () => {
            const r = quadro ? await renomearQuadro(quadro.id, nome) : await criarQuadro(nome);
            if (!r.ok) return setErro(r.erro);
            mudar(false);
            if (r.id) router.push(`/boards/${r.id}`);
          });
        }}>
          <Campo rotulo="Nome" id="nome-do-board" placeholder="Ex.: Clínicas" defaultValue={quadro?.nome} maxLength={60} autoComplete="off" />
          {erro && <p role="alert" className="text-sm">{erro}</p>}
          <Button type="submit" disabled={salvando}>{quadro ? "Salvar" : "Criar board"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
