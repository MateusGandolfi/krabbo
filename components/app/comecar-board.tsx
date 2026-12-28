"use client";

import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { importarLeads } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Marca } from "./marca";

export function ComecarBoard({ quadroId }: { quadroId?: string }) {
  const [enviando, iniciar] = useTransition();
  return (
    <div className="grid max-w-md justify-items-center gap-4 text-center">
      <Marca className="size-20" />
      <h2 className="text-2xl font-semibold tracking-tight">Comece pelos seus leads</h2>
      <p className="text-muted-foreground">Cadastre conversando pelo MCP, crie o primeiro no board ou veja como fica com contatos fictícios.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/configuracoes?aba=conectar" className={buttonVariants()}>Conectar MCP</Link>
        <Link href="/configuracoes?aba=dados" className={buttonVariants({ variant: "outline" })}>Importar arquivo</Link>
        <Link href={quadroId ? `/boards/${quadroId}` : "/boards"} className={buttonVariants({ variant: "outline" })}>Ir para o board</Link>
        {quadroId && (
          <Button variant="outline" disabled={enviando} onClick={() => iniciar(async () => {
            const r = await importarLeads(quadroId, null);
            if (!r.ok) toast.error(r.erro);
          })}>Usar exemplos</Button>
        )}
      </div>
    </div>
  );
}
