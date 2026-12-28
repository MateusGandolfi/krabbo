"use client";

import { MoreHorizontal, Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { excluirQuadro } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { plural, reais } from "@/lib/formato";
import { Confirmar } from "./confirmar";
import { DialogoDeQuadro } from "./dialogo-de-quadro";
import { Topo } from "./topo";
import { Vidro } from "./vidro";

type Item = { id: string; nome: string; leads: number; retornar: number; proposta: number; fechados: number };

export function ListaDeQuadros({ quadros }: { quadros: Item[] }) {
  const [criando, setCriando] = useState(false);
  const [renomear, setRenomear] = useState<Item>();
  const [excluir, setExcluir] = useState<Item>();
  return (
    <>
      <Topo atual="Boards"><Button onClick={() => setCriando(true)}><Plus /> Novo board</Button></Topo>
      <main className="grid content-start gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {quadros.map((q) => (
          <Vidro key={q.id} className="p-5 transition-transform hover:-translate-y-0.5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="min-w-0 text-lg font-semibold"><Link href={`/boards/${q.id}`} className="block truncate after:absolute after:inset-0 after:rounded-[inherit]">{q.nome}</Link></h2>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="relative z-10 -mt-1.5 -mr-1.5" aria-label={`Opções de ${q.nome}`} />}><MoreHorizontal /></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setRenomear(q)}>Renomear</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setExcluir(q)}>Excluir</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <p className="text-sm text-muted-foreground">{plural(q.leads, "lead", "leads")}{q.retornar > 0 && `, ${q.retornar} para retornar`}</p>
            <dl className="mt-6 flex gap-8 text-sm">
              <div><dt className="text-muted-foreground">Em proposta</dt><dd className="text-lg font-semibold">{reais(q.proposta)}</dd></div>
              <div><dt className="text-muted-foreground">Fechados</dt><dd className="text-lg font-semibold">{q.fechados}</dd></div>
            </dl>
          </Vidro>
        ))}
        {quadros.length === 0 && <Vidro className="p-6"><p>Crie um board para separar seus leads por área, cidade ou tipo de serviço.</p></Vidro>}
      </main>
      <DialogoDeQuadro aberto={criando} mudar={setCriando} />
      <DialogoDeQuadro key={renomear?.id} aberto={!!renomear} mudar={() => setRenomear(undefined)} quadro={renomear} />
      <Confirmar aberto={!!excluir} fechar={() => setExcluir(undefined)} titulo={`Excluir ${excluir?.nome}?`} acao="Excluir board"
        texto={excluir?.leads ? `${plural(excluir.leads, "lead será apagado", "leads serão apagados")} junto, com o histórico. Não dá para desfazer.` : "O board está vazio."}
        confirmar={async () => { const r = await excluirQuadro(excluir!.id); if (r.ok) toast("Board excluído"); else toast.error(r.erro); }} />
    </>
  );
}
