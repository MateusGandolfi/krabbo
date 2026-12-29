"use client";

import { Copy, ExternalLink, MapPin, MoreHorizontal, Pencil, Phone, Send, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { toast } from "sonner";
import { anotar, excluirLead, moverLead, registrarConversa, restaurar, trocarDeQuadro, type Resultado } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { celular, dataCurta, haQuanto, reais } from "@/lib/formato";
import { calorDe, ETAPAS, foiFechado, FORA, linkDoWhatsApp, mover, nomeDaEtapa, podeEnviar, type Etapa, type Lead } from "@/lib/leads";
import { cn } from "@/lib/utils";
import { Confirmar } from "./confirmar";
import { DialogoDeLead } from "./dialogo-de-lead";
import { DialogoDeValor } from "./dialogo-de-valor";
import { WhatsAppIcon } from "./icones-de-marca";

// O lead aberto fica no endereço (?lead=): a tela de trás guarda os filtros, e o voltar do celular fecha o modal.
export function useLeadAberto() {
  const leadAberto = useSearchParams().get("lead");
  const abriuAqui = useRef(false);
  return {
    leadAberto,
    abrir: (id: string) => { abriuAqui.current = true; window.history.pushState(null, "", `?lead=${id}`); },
    fechar: () => {
      if (!new URLSearchParams(window.location.search).has("lead")) return;
      if (abriuAqui.current) window.history.back(); else window.history.replaceState(null, "", window.location.pathname);
      abriuAqui.current = false;
    },
  };
}

// Continua sendo um link: Ctrl+clique abre o lead em outra aba.
export function LinkDoLead({ id, abrir, ...props }: Omit<React.ComponentProps<"a">, "id"> & { id: string; abrir: (id: string) => void }) {
  return <a href={`?lead=${id}`} {...props} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); abrir(id); }} />;
}

type Props = { quadroId: string; quadros: { id: string; nome: string }[]; manutencao: string; hoje: string; noLimite: boolean; fechar: () => void };

export function ModalDoLead({ lead, ...props }: Props & { lead?: Lead }) {
  // Guarda o último para o conteúdo não sumir durante a animação de fechar.
  const [ultimo, setUltimo] = useState({ lead, quadroId: props.quadroId });
  if (lead && lead !== ultimo.lead) setUltimo({ lead, quadroId: props.quadroId });
  const visto = lead ?? ultimo.lead;
  return (
    <Dialog open={!!lead} onOpenChange={(a) => { if (!a) props.fechar(); }}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] content-start gap-5 sm:max-w-5xl sm:p-6 *:data-[slot=dialog-close]:top-5 *:data-[slot=dialog-close]:right-3 *:data-[slot=dialog-close]:size-10 sm:*:data-[slot=dialog-close]:top-6 sm:*:data-[slot=dialog-close]:right-5 md:*:data-[slot=dialog-close]:size-9">
        {visto && <Conteudo key={visto.id} {...props} quadroId={lead ? props.quadroId : ultimo.quadroId} lead={visto} />}
      </DialogContent>
    </Dialog>
  );
}

function Conteudo({ lead: salvo, quadroId, quadros, manutencao, hoje, noLimite, fechar }: Props & { lead: Lead }) {
  const [lead, trocar] = useOptimistic(salvo);
  const [mensagem, setMensagem] = useState(salvo.mensagem);
  const [nota, setNota] = useState(salvo.nota);
  const [aberto, setAberto] = useState<"editar" | "excluir" | "valor" | "liberar">();
  const fecharDialogo = () => setAberto(undefined);
  const calor = calorDe(lead, hoje);
  const bloqueado = lead.etapa === "bloqueado";

  const fazer = (acao: () => Promise<Resultado>, depois?: () => void, previa?: Lead) => startTransition(async () => {
    if (previa) trocar(previa);
    const r = await acao();
    if (r.ok) depois?.(); else toast.error(r.erro);
  });

  const guardados = useRef({ mensagem, nota });
  const guardar = () => {
    if (mensagem === guardados.current.mensagem && nota === guardados.current.nota) return;
    const antes = guardados.current;
    guardados.current = { mensagem, nota };
    startTransition(async () => {
      const r = await anotar(salvo.id, { mensagem, nota });
      if (r.ok) toast("Texto salvo"); else { guardados.current = antes; toast.error(r.erro); }
    });
  };
  // Fechar pelo Esc ou pelo voltar do celular não passa pelo blur: salva ao sair.
  const aoSair = useRef(guardar);
  useEffect(() => { aoSair.current = guardar; });
  useEffect(() => () => aoSair.current(), []);

  const levar = (etapa: Etapa) => {
    if (etapa === lead.etapa) return;
    const antes = { ...lead, mensagem, nota };
    fazer(() => moverLead(lead.id, etapa), () => {
      if (foiFechado(etapa) && lead.cobrado === null) return setAberto("valor");
      toast(`Etapa: ${nomeDaEtapa(etapa)}`, { action: { label: "Desfazer", onClick: () => fazer(() => restaurar(antes), undefined, antes) } });
    }, mover(lead, etapa, hoje));
  };

  const dados = [["O que encontrei", lead.achado], ["O que oferecer", lead.oferta], ["Só o conserto", lead.conserto], ["Manutenção", manutencao]].filter(([, valor]) => valor);
  const temContato = lead.whatsapp || lead.telefone || lead.endereco || lead.fontes.length > 0;

  return (
    <>
      <header className="grid gap-4">
        <div className="flex items-start gap-2 pr-10">
          <div className="mr-auto min-w-0">
            <DialogTitle className="text-xl leading-tight font-semibold tracking-tight sm:text-2xl">{lead.nome}</DialogTitle>
            <DialogDescription className="mt-1">{[lead.area, lead.foco, `Prioridade ${lead.prioridade}`].filter(Boolean).join(" · ")}</DialogDescription>
          </div>
          <Button variant="outline" aria-label="Editar" onClick={() => setAberto("editar")}><Pencil /> <span className="max-sm:hidden">Editar</span></Button>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="Mais opções" />}><MoreHorizontal /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {FORA.filter((f) => f.id !== lead.etapa).map((f) => <DropdownMenuItem key={f.id} onClick={() => (bloqueado ? setAberto("liberar") : levar(f.id))}>{f.nome}</DropdownMenuItem>)}
              <DropdownMenuItem onClick={() => setAberto("excluir")}>Excluir lead</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div role="group" aria-label="Etapa" className="grid grid-cols-3 gap-1 rounded-xl border bg-(--campo) p-1 sm:grid-cols-6">
          {ETAPAS.map((e) => (
            <button key={e.id} aria-pressed={lead.etapa === e.id} onClick={() => (bloqueado ? setAberto("liberar") : levar(e.id))}
              className={cn("min-h-10 rounded-lg px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60 md:min-h-9", lead.etapa === e.id ? "bg-primary text-primary-foreground" : "hover:bg-accent")}>{e.nome}</button>
          ))}
        </div>
        {FORA.some((f) => f.id === lead.etapa) && <p>Fora do board: {nomeDaEtapa(lead.etapa)}.</p>}
      </header>

      <div className="grid gap-x-8 gap-y-6 max-md:grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-6">
          <section>
            {lead.confirmar && lead.etapa === "enviar" && (
              <p className="mb-4 flex gap-2.5 rounded-xl border bg-muted p-3"><TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" /><span><b className="block font-semibold">Confirme antes de chamar</b>{lead.confirmar}</span></p>
            )}
            <Label htmlFor="mensagem" className="mb-2 text-base font-semibold">Mensagem</Label>
            <Textarea id="mensagem" className="min-h-32" maxLength={2000} value={mensagem} onChange={(e) => setMensagem(e.target.value)} onBlur={guardar} />
            <div className="mt-3 flex flex-wrap gap-2">
              {podeEnviar(lead)
                ? <a href={linkDoWhatsApp({ ...lead, mensagem })} target="_blank" rel="noreferrer" className={cn(buttonVariants(), "max-sm:w-full")}><WhatsAppIcon /> Abrir no WhatsApp</a>
                : <Button disabled className="max-sm:w-full"><WhatsAppIcon /> Abrir no WhatsApp</Button>}
              <Button variant="outline" disabled={bloqueado} className="max-sm:flex-1" onClick={() => navigator.clipboard.writeText(mensagem).then(() => toast("Mensagem copiada"), () => toast.error("Não consegui copiar."))}><Copy /> Copiar</Button>
              {lead.etapa === "enviar" && <Button variant="outline" className="max-sm:flex-1" onClick={() => levar("enviado")}><Send /> Marcar como enviado</Button>}
            </div>
            <p className="mt-3 text-muted-foreground">
              {bloqueado ? "Envio bloqueado: pediu para não ser contatado."
                : !lead.whatsapp ? "Sem WhatsApp cadastrado."
                : lead.etapa === "enviar" && noLimite ? "Você chegou ao limite de hoje. Melhor continuar amanhã."
                : "O WhatsApp abre com o texto pronto. Quem envia é você."}
            </p>
          </section>
          <section>
            <h3 className="text-base font-semibold">Conversas</h3>
            <p className="text-muted-foreground">{calor ? `Última conversa ${haQuanto(calor.dias)}.${calor.retornar ? " Vale retornar." : ""}` : lead.historico.length ? "" : "Nenhuma conversa ainda."}</p>
            {!bloqueado && lead.etapa !== "enviar" && (
              <form className="mt-3 flex gap-2" onSubmit={(e) => {
                e.preventDefault();
                const form = e.currentTarget;
                const texto = String(new FormData(form).get("conversa")).trim();
                if (texto) fazer(() => registrarConversa(lead.id, texto), () => { form.reset(); toast("Conversa registrada"); });
              }}>
                <Input name="conversa" aria-label="O que aconteceu na conversa" placeholder="Ex.: pediu para ligar na sexta" maxLength={300} autoComplete="off" />
                <Button type="submit" variant="outline">Registrar</Button>
              </form>
            )}
            <ol className="mt-3 grid gap-2">
              {lead.historico.toReversed().map((h, i) => <li key={lead.historico.length - i} className="grid grid-cols-[3rem_1fr]"><time dateTime={h.dia} className="text-muted-foreground tabular-nums">{dataCurta(h.dia)}</time><span>{h.texto}</span></li>)}
            </ol>
          </section>
        </div>

        <div className="grid min-w-0 content-start gap-6 md:border-l md:pl-8">
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            <Valor nome="Estimado" valor={lead.preco > 0 ? reais(lead.preco) : "Sem preço"} />
            {lead.minimo > 0 && <Valor nome="Mínimo" valor={reais(lead.minimo)} />}
            {foiFechado(lead.etapa) && <Valor nome="Cobrado" valor={lead.cobrado === null ? <Button size="sm" onClick={() => setAberto("valor")}>Informar</Button> : reais(lead.cobrado)} />}
          </dl>
          {temContato && (
            <section>
              <h3 className="mb-2 text-base font-semibold">Contato</h3>
              <ul className="grid gap-2 *:flex *:min-w-0 *:gap-2.5 [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0">
                {lead.whatsapp && <li><WhatsAppIcon /><span className="tabular-nums">{celular(lead.whatsapp)}</span></li>}
                {lead.telefone && <li><Phone aria-hidden /><span className="tabular-nums">{lead.telefone}</span></li>}
                {lead.endereco && <li><MapPin aria-hidden />{lead.endereco}</li>}
                {lead.fontes.map((f) => <li key={f}><ExternalLink aria-hidden /><a href={f} target="_blank" rel="noreferrer" className="min-w-0 truncate underline underline-offset-4">{f.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</a></li>)}
              </ul>
            </section>
          )}
          {(dados.length > 0 || (lead.confirmar && lead.etapa !== "enviar")) && (
            <dl className="grid gap-3.5">
              {dados.map(([nome, valor]) => <Texto key={nome} nome={nome} valor={valor} />)}
              {lead.confirmar && lead.etapa !== "enviar" && <Texto nome="Para confirmar" valor={lead.confirmar} />}
            </dl>
          )}
          {quadros.length > 1 && (
            <div>
              <Label className="mb-2 text-base font-semibold">Board</Label>
              <Select items={Object.fromEntries(quadros.map((q) => [q.id, q.nome]))} value={quadroId} onValueChange={(id) => {
                if (id && id !== quadroId) fazer(() => trocarDeQuadro(lead.id, id), () => { toast(`${lead.nome} foi para ${quadros.find((q) => q.id === id)?.nome}`); fechar(); });
              }}>
                <SelectTrigger aria-label="Board" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{quadros.map((q) => <SelectItem key={q.id} value={q.id}>{q.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="nota" className="mb-2 text-base font-semibold">Anotações</Label>
            <Textarea id="nota" className="min-h-20" maxLength={4000} value={nota} onChange={(e) => setNota(e.target.value)} onBlur={guardar} />
          </div>
        </div>
      </div>

      <DialogoDeLead key={`${aberto}`} aberto={aberto === "editar"} mudar={fecharDialogo} quadroId={quadroId} lead={{ ...lead, mensagem, nota }} />
      <DialogoDeValor lead={aberto === "valor" ? lead : undefined} fechar={fecharDialogo} />
      <Confirmar aberto={aberto === "excluir"} fechar={fecharDialogo} titulo={`Excluir ${lead.nome}?`} acao="Excluir lead"
        texto="O histórico vai junto e não dá para desfazer. Se a pessoa pediu para sair, use Não contatar, para não chamar de novo sem querer."
        confirmar={async () => { const r = await excluirLead(lead.id); if (!r.ok) { toast.error(r.erro); return; } guardados.current = { mensagem, nota }; toast("Lead excluído"); fechar(); }} />
      <Confirmar aberto={aberto === "liberar"} fechar={fecharDialogo} titulo="Essa pessoa pediu para não ser contatada" acao="Ela me procurou"
        texto="Só libere se ela procurou você de novo. O lead volta em Respondeu." confirmar={async () => levar("respondeu")} />
    </>
  );
}

function Valor({ nome, valor }: { nome: string; valor: React.ReactNode }) {
  return <div><dt className="text-muted-foreground">{nome}</dt><dd className="text-xl font-semibold">{valor}</dd></div>;
}
function Texto({ nome, valor }: { nome: string; valor: string }) {
  return <div><dt className="text-muted-foreground">{nome}</dt><dd className="mt-0.5 whitespace-pre-line">{valor}</dd></div>;
}
