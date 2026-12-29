"use client";

import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { Plus, Search } from "lucide-react";
import { startTransition, useOptimistic, useState } from "react";
import { toast } from "sonner";
import { moverLead, restaurar } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { haQuanto, reais } from "@/lib/formato";
import { calorDe, ETAPAS, foiFechado, FORA, mover, nomeDaEtapa, type Etapa, type Lead } from "@/lib/leads";
import { cn } from "@/lib/utils";
import { DialogoDeLead } from "./dialogo-de-lead";
import { DialogoDeValor } from "./dialogo-de-valor";
import { FiltroDePrioridade } from "./filtro-de-prioridade";
import { LinkDoLead, ModalDoLead, useLeadAberto } from "./modal-do-lead";
import { Topo } from "./topo";
import { refratar } from "./vidro";

const PESO = { A: 0, B: 1, C: 2 };

type Props = { quadro: { id: string; nome: string }; quadros: { id: string; nome: string }[]; leads: Lead[]; hoje: string; enviosHoje: number; limite: number; manutencao: string };

export function Quadro({ quadro, quadros, leads, hoje, enviosHoje, limite, manutencao }: Props) {
  const { leadAberto, abrir, fechar } = useLeadAberto();
  const [lista, trocar] = useOptimistic(leads, (atuais, novo: Lead) => atuais.map((l) => (l.id === novo.id ? novo : l)));
  const [busca, setBusca] = useState("");
  const [prioridade, setPrioridade] = useState("");
  const [soRetorno, setSoRetorno] = useState(false);
  const [arrastando, setArrastando] = useState<string>();
  const [criando, setCriando] = useState(false);
  const [vendoFora, setVendoFora] = useState(false);
  const [fechou, setFechou] = useState<Lead>();
  // No celular o arraste começa segurando o cartão, para não brigar com a rolagem.
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }),
  );

  function levar(lead: Lead, etapa: Etapa) {
    if (lead.etapa === etapa) return;
    startTransition(async () => {
      trocar(mover(lead, etapa, hoje));
      const r = await moverLead(lead.id, etapa);
      if (!r.ok) return void toast.error(r.erro);
      if (foiFechado(etapa) && lead.cobrado === null) return setFechou(lead);
      toast(`${lead.nome}: ${nomeDaEtapa(etapa)}`, { action: { label: "Desfazer", onClick: () => startTransition(async () => {
        trocar(lead);
        const volta = await restaurar(lead);
        if (!volta.ok) toast.error(volta.erro);
      }) } });
    });
  }
  const soltar = ({ active, over }: DragEndEvent) => {
    setArrastando(undefined);
    const lead = lista.find((l) => l.id === active.id);
    if (lead && over) levar(lead, over.id as Etapa);
  };

  const procura = busca.trim().toLowerCase();
  const visiveis = lista.filter((l) => (!prioridade || l.prioridade === prioridade) && (!soRetorno || calorDe(l, hoje)?.retornar) && (!procura || `${l.nome} ${l.foco} ${l.area}`.toLowerCase().includes(procura)));
  const filtrando = procura || soRetorno || prioridade;
  const retornar = lista.filter((l) => calorDe(l, hoje)?.retornar).length;
  const fora = lista.filter((l) => FORA.some((f) => f.id === l.etapa));
  const nomeDe = (id: string | number) => lista.find((l) => l.id === id)?.nome ?? "Lead";
  const pego = lista.find((l) => l.id === arrastando);

  return (
    <>
      <Topo trilha={[{ nome: "Boards", href: "/boards" }]} atual={quadro.nome}>
        <p className="mr-2 text-sm text-muted-foreground max-[84rem]:hidden">Contatos hoje: <b className="font-semibold text-foreground">{enviosHoje} de {limite}</b></p>
        <div className="relative max-sm:order-1 max-sm:w-[58%]">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Buscar lead" placeholder="Buscar" className="pl-8 sm:w-32 2xl:w-44" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <FiltroDePrioridade valor={prioridade} mudar={setPrioridade} className="max-sm:flex-1" />
        <Button variant={soRetorno ? "default" : "outline"} aria-pressed={soRetorno} onClick={() => setSoRetorno(!soRetorno)} className="max-sm:order-1 max-sm:flex-1">Retornar ({retornar})</Button>
        <Button variant="outline" onClick={() => setVendoFora(true)} className="max-sm:order-1 max-sm:flex-1">Fora do board ({fora.length})</Button>
        <Button onClick={() => setCriando(true)}><Plus /> Novo lead</Button>
      </Topo>

      <DndContext id="quadro" sensors={sensores} onDragStart={(e) => setArrastando(String(e.active.id))} onDragCancel={() => setArrastando(undefined)} onDragEnd={soltar}
        accessibility={{
          screenReaderInstructions: { draggable: "Espaço pega o cartão, as setas movem e Espaço solta. Esc cancela. Enter abre o lead." },
          announcements: {
            onDragStart: ({ active }) => `Pegou ${nomeDe(active.id)}`,
            onDragOver: ({ over }) => (over ? `Sobre ${nomeDaEtapa(over.id as Etapa)}` : "Fora das etapas"),
            onDragEnd: ({ active, over }) => (over ? `${nomeDe(active.id)} foi para ${nomeDaEtapa(over.id as Etapa)}` : "Soltou sem mudar"),
            onDragCancel: () => "Arraste cancelado",
          },
        }}>
        <main className={cn("-mx-2 grid flex-1 auto-cols-[82%] grid-flow-col gap-3 overflow-x-auto px-2 pb-2 sm:auto-cols-[minmax(15.5rem,1fr)] md:h-[calc(100dvh-6.25rem)] md:flex-none", !arrastando && "max-sm:snap-x max-sm:snap-mandatory")}>
          {ETAPAS.map((e) => {
            const daEtapa = visiveis.filter((l) => l.etapa === e.id).sort((a, b) => (a.contatoEm ?? "").localeCompare(b.contatoEm ?? "") || PESO[a.prioridade] - PESO[b.prioridade]);
            const soma = daEtapa.reduce((n, l) => n + (l.cobrado ?? l.preco), 0);
            return (
              <Coluna key={e.id} id={e.id} nome={e.nome} quantos={daEtapa.length} soma={soma}>
                {daEtapa.map((l) => <Cartao key={l.id} lead={l} hoje={hoje} abrir={abrir} />)}
                {e.id === "enviar" && !filtrando && <li><button onClick={() => setCriando(true)} className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed text-sm text-muted-foreground hover:bg-accent hover:text-foreground"><Plus className="size-4" /> Novo lead</button></li>}
                {(e.id !== "enviar" || filtrando) && daEtapa.length === 0 && <li className="px-2 py-1 text-sm text-muted-foreground">{filtrando ? "Nada com esse filtro" : "Solte um cartão aqui"}</li>}
              </Coluna>
            );
          })}
        </main>
        <DragOverlay>{pego && <div className="rotate-2 rounded-2xl bg-popover shadow-2xl"><Miolo lead={pego} hoje={hoje} /></div>}</DragOverlay>
      </DndContext>

      <DialogoDeLead aberto={criando} mudar={setCriando} quadroId={quadro.id} areas={[...new Set(lista.map((l) => l.area).filter(Boolean))]} />
      <ModalDoLead lead={leads.find((l) => l.id === leadAberto)} quadroId={quadro.id} quadros={quadros} manutencao={manutencao} hoje={hoje} noLimite={enviosHoje >= limite} fechar={fechar} />
      <DialogoDeValor lead={fechou} fechar={() => setFechou(undefined)} />
      <Dialog open={vendoFora} onOpenChange={setVendoFora}>
        <DialogContent>
          <DialogTitle>Fora do board</DialogTitle>
          {fora.length === 0 ? <p className="text-muted-foreground">Quem não tem interesse ou pediu para não ser contatado aparece aqui.</p> : (
            <ul className="-mx-2">{fora.map((l) => (
              <li key={l.id}><LinkDoLead id={l.id} abrir={(id) => { setVendoFora(false); abrir(id); }} className="flex justify-between gap-4 rounded-lg px-2 py-2.5 hover:bg-accent"><b className="truncate font-medium">{l.nome}</b><span className="shrink-0 text-muted-foreground">{nomeDaEtapa(l.etapa)}</span></LinkDoLead></li>
            ))}</ul>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Coluna({ id, nome, quantos, soma, children }: { id: Etapa; nome: string; quantos: number; soma: number; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <section ref={refratar} data-etapa={id} aria-label={nome} className="vidro flex min-h-0 snap-center flex-col max-md:min-h-[60dvh]">
      <div ref={setNodeRef} className={cn("flex min-h-0 flex-1 flex-col rounded-[inherit] transition-colors", isOver && "bg-accent")}>
        <h2 className="flex items-baseline gap-2 px-4 pt-4 pb-3 font-semibold">{nome} <span className="rounded-md bg-muted px-1.5 text-sm font-normal text-muted-foreground">{quantos}</span>{soma > 0 && <span className="ml-auto text-sm font-normal text-muted-foreground">{reais(soma)}</span>}</h2>
        <ul className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto px-2.5 pb-3 [scrollbar-width:thin]">{children}</ul>
      </div>
    </section>
  );
}

function Cartao({ lead, hoje, abrir }: { lead: Lead; hoje: string; abrir: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: lead.id });
  return (
    <li>
      <LinkDoLead ref={setNodeRef} id={lead.id} abrir={abrir} draggable={false} {...attributes} {...listeners} role={undefined}
        className={cn("block touch-manipulation rounded-2xl outline-none select-none [-webkit-touch-callout:none] focus-visible:ring-3 focus-visible:ring-ring/60", isDragging && "opacity-35")}>
        <Miolo lead={lead} hoje={hoje} />
      </LinkDoLead>
    </li>
  );
}

// A barrinha enche quando há conversa e vai esvaziando conforme os dias passam.
function Miolo({ lead, hoje }: { lead: Lead; hoje: string }) {
  const calor = calorDe(lead, hoje);
  const situacao = calor ? (calor.retornar ? `Retornar, ${haQuanto(calor.dias)}` : `Falou ${haQuanto(calor.dias)}`)
    : lead.etapa === "enviar" ? `Prioridade ${lead.prioridade}`
    : foiFechado(lead.etapa) && lead.cobrado === null ? "Falta o valor" : "";
  return (
    <div className="grid gap-0.5 rounded-2xl border p-3.5 text-sm bg-card transition-colors hover:border-ring/40">
      <b className="leading-snug font-semibold">{lead.nome}</b>
      <span className="line-clamp-2 text-muted-foreground">{lead.foco || lead.area}</span>
      <span className="mt-2.5 flex flex-wrap justify-between gap-x-3">
        <span className="font-semibold tabular-nums">{lead.cobrado ?? lead.preco ? reais(lead.cobrado ?? lead.preco) : "Sem preço"}</span>
        <span className={calor?.retornar ? "" : "text-muted-foreground"}>{situacao}</span>
      </span>
      {calor && <span aria-hidden className="mt-2 h-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full" style={{ width: `${Math.max(4, calor.calor * 100)}%`, background: "var(--barra-cobrado)" }} /></span>}
    </div>
  );
}
