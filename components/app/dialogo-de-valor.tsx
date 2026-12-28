"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { informarCobrado } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { lerValor, reais } from "@/lib/formato";
import type { Lead } from "@/lib/leads";
import { Campo } from "./campo";

export function DialogoDeValor({ lead, fechar }: { lead?: Lead; fechar: () => void }) {
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  return (
    <Dialog open={!!lead} onOpenChange={(a) => { if (!a) { setErro(""); fechar(); } }}>
      <DialogContent>
        <DialogTitle>Por quanto você fechou?</DialogTitle>
        <DialogDescription>{lead?.nome}{lead && lead.preco > 0 && `. A estimativa era ${reais(lead.preco)}.`}</DialogDescription>
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          const texto = String(new FormData(e.currentTarget).get("cobrado")).trim();
          const valor = lerValor(texto);
          if (!texto || !Number.isFinite(valor)) return setErro("Informe o valor em reais.");
          iniciar(async () => {
            const r = await informarCobrado(lead!.id, valor);
            if (!r.ok) return setErro(r.erro);
            toast(`${lead!.nome}: ${reais(valor)}`);
            setErro("");
            fechar();
          });
        }}>
          <Campo key={lead?.id} rotulo="Valor cobrado (R$)" id="cobrado" inputMode="decimal" autoComplete="off" defaultValue={(lead?.cobrado ?? lead?.preco)?.toLocaleString("pt-BR")} />
          {erro && <p role="alert" className="text-sm">{erro}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={salvando} className="flex-1">Salvar valor</Button>
            <Button type="button" variant="outline" onClick={fechar}>Agora não</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
