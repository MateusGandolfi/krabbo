"use client";

import { Copy, MessageCircle, MoreHorizontal, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useOptimistic, useState } from "react";
import { toast } from "sonner";
import { anotar, excluirLead, moverLead, registrarConversa, restaurar, trocarDeQuadro, type Resultado } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { Topo } from "./topo";
import { Vidro } from "./vidro";

type Props = { lead: Lead; quadro: { id: string; nome: string }; quadros: { id: string; nome: string }[]; manutencao: string; hoje: string; noLimite: boolean };

export function PaginaDoLead({ lead: salvo, quadro, quadros, manutencao, hoje, noLimite }: Props) {
  const router = useRouter();
  const [lead, trocar] = useOptimistic(salvo);
  const [mensagem, setMensagem] = useState(salvo.mensagem);
  const [nota, setNota] = useState(salvo.nota);
  const [aberto, setAberto] = useState<"editar" | "excluir" | "valor" | "liberar">();
  const fechar = () => setAberto(undefined);
  const calor = calorDe(lead, hoje);
  const bloqueado = lead.etapa === "bloqueado";

  const fazer = (acao: () => Promise<Resultado>, depois?: () => void, previa?: Lead) => startTransition(async () => {
    if (previa) trocar(previa);
    const r = await acao();
    if (r.ok) depois?.(); else toast.error(r.erro);
  });
  const guardar = () => { if (mensagem !== salvo.mensagem || nota !== salvo.nota) fazer(() => anotar(lead.id, { mensagem, nota }), () => toast("Texto salvo")); };
  const levar = (etapa: Etapa) => {
    if (etapa === lead.etapa) return;
    const antes = { ...lead, mensagem, nota };
    fazer(() => moverLead(lead.id, etapa), () => {
      if (foiFechado(etapa) && lead.cobrado === null) return setAberto("valor");
      toast(`Etapa: ${nomeDaEtapa(etapa)}`, { action: { label: "Desfazer", onClick: () => fazer(() => restaurar(antes), undefined, antes) } });
    }, mover(lead, etapa, hoje));
  };

  const dados: [string, React.ReactNode][] = [
    ["O que encontrei", lead.achado], ["O que oferecer", lead.oferta], ["Confirme antes", lead.confirmar], ["Só o conserto", lead.conserto], ["Manutenção", manutencao],
    ["Contato", [celular(lead.whatsapp), lead.telefone, lead.endereco].filter(Boolean).join(" · ")],
    ["Fontes", lead.fontes.length > 0 && lead.fontes.map((f) => <a key={f} href={f} target="_blank" rel="noreferrer" className="mr-3 underline underline-offset-4">{new URL(f).hostname.replace(/^www\./, "")}</a>)],
  ];
  const itensDoQuadro = Object.fromEntries(quadros.map((q) => [q.id, q.nome]));

  return (
    <>
      <Topo trilha={[{ nome: "Boards", href: "/boards" }, { nome: quadro.nome, href: `/boards/${quadro.id}` }]} atual={lead.nome}>
        <Button variant="outline" onClick={() => setAberto("editar")}><Pencil /> Editar</Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="Mais opções" />}><MoreHorizontal /></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {FORA.filter((f) => f.id !== lead.etapa).map((f) => <DropdownMenuItem key={f.id} onClick={() => (bloqueado ? setAberto("liberar") : levar(f.id))}>{f.nome}</DropdownMenuItem>)}
            <DropdownMenuItem onClick={() => setAberto("excluir")}>Excluir lead</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Topo>

      <main className="grid flex-1 content-start gap-3 xl:grid-cols-[1.25fr_1fr]">
        <Vidro className="p-5 sm:p-6 xl:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{lead.nome}</h2>
              <p className="text-muted-foreground">{[lead.area, lead.foco].filter(Boolean).join(" · ")}</p>
            </div>
            <dl className="flex flex-wrap gap-x-8 gap-y-2">
              <Valor nome="Estimado" valor={lead.preco > 0 ? reais(lead.preco) : "Sem preço"} />
              {lead.minimo > 0 && <Valor nome="Mínimo" valor={reais(lead.minimo)} />}
              {foiFechado(lead.etapa) && <Valor nome="Cobrado" valor={lead.cobrado === null ? <Button size="sm" onClick={() => setAberto("valor")}>Informar</Button> : reais(lead.cobrado)} />}
            </dl>
          </div>
          <div role="group" aria-label="Etapa" className="mt-5 grid grid-cols-3 gap-1 rounded-xl border bg-(--campo) p-1 sm:grid-cols-6">
            {ETAPAS.map((e) => (
              <button key={e.id} aria-pressed={lead.etapa === e.id} onClick={() => (bloqueado ? setAberto("liberar") : levar(e.id))}
                className={cn("min-h-10 rounded-lg px-2 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/60 md:min-h-9", lead.etapa === e.id ? "bg-primary text-primary-foreground" : "hover:bg-accent")}>{e.nome}</button>
            ))}
          </div>
          {FORA.some((f) => f.id === lead.etapa) && <p className="mt-3 text-sm">Fora do board: {nomeDaEtapa(lead.etapa)}.</p>}
        </Vidro>

        <div className="grid content-start gap-3">
          <Vidro className="p-5 sm:p-6">
            <Label htmlFor="mensagem" className="mb-2 text-base font-semibold">Mensagem</Label>
            <Textarea id="mensagem" className="min-h-32" maxLength={2000} value={mensagem} onChange={(e) => setMensagem(e.target.value)} onBlur={guardar} />
            <div className="mt-3 flex flex-wrap gap-2">
              {podeEnviar(lead)
                ? <a href={linkDoWhatsApp({ ...lead, mensagem })} target="_blank" rel="noreferrer" className={buttonVariants()}><MessageCircle /> Abrir no WhatsApp</a>
                : <Button disabled><MessageCircle /> Abrir no WhatsApp</Button>}
              <Button variant="outline" disabled={bloqueado} onClick={() => navigator.clipboard.writeText(mensagem).then(() => toast("Mensagem copiada"), () => toast.error("Não consegui copiar."))}><Copy /> Copiar</Button>
              {lead.etapa === "enviar" && <Button variant="outline" onClick={() => levar("enviado")}>Marcar como enviado</Button>}
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {bloqueado ? "Envio bloqueado: pediu para não ser contatado."
                : !lead.whatsapp ? "Sem WhatsApp cadastrado."
                : lead.etapa === "enviar" && noLimite ? "Você chegou ao limite de hoje. Melhor continuar amanhã."
                : "O WhatsApp abre com o texto pronto. Quem envia é você."}
            </p>
          </Vidro>
          <Vidro className="p-5 sm:p-6">
            <h2 className="font-semibold">Conversas</h2>
            <p className="mt-1 text-sm text-muted-foreground">{calor ? `Última conversa ${haQuanto(calor.dias)}.${calor.retornar ? " Vale retornar." : ""}` : lead.historico.length ? "" : "Nenhuma conversa ainda."}</p>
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
            <ol className="mt-4 grid gap-2.5 text-sm">
              {lead.historico.toReversed().map((h, i) => <li key={lead.historico.length - i} className="grid grid-cols-[3rem_1fr]"><time dateTime={h.dia} className="text-muted-foreground tabular-nums">{dataCurta(h.dia)}</time><span>{h.texto}</span></li>)}
            </ol>
          </Vidro>
        </div>

        <div className="grid content-start gap-3">
          <Vidro className="p-5 sm:p-6">
            <h2 className="mb-4 font-semibold">Sobre o lead</h2>
            <dl className="grid gap-4 text-sm">
              {dados.map(([nome, valor]) => valor && <div key={nome}><dt className="text-muted-foreground">{nome}</dt><dd className="mt-0.5 text-[.95rem] whitespace-pre-line">{valor}</dd></div>)}
              {quadros.length > 1 && (
                <div><dt className="mb-1 text-muted-foreground">Board</dt><dd>
                  <Select items={itensDoQuadro} value={quadro.id} onValueChange={(id) => { if (id && id !== quadro.id) fazer(() => trocarDeQuadro(lead.id, id), () => router.replace(`/boards/${id}/${lead.id}`)); }}>
                    <SelectTrigger aria-label="Board"><SelectValue /></SelectTrigger>
                    <SelectContent>{quadros.map((q) => <SelectItem key={q.id} value={q.id}>{q.nome}</SelectItem>)}</SelectContent>
                  </Select>
                </dd></div>
              )}
            </dl>
          </Vidro>
          <Vidro className="p-5 sm:p-6">
            <Label htmlFor="nota" className="mb-2 text-base font-semibold">Anotações</Label>
            <Textarea id="nota" className="min-h-24" maxLength={4000} value={nota} onChange={(e) => setNota(e.target.value)} onBlur={guardar} />
          </Vidro>
        </div>
      </main>

      <DialogoDeLead key={`${aberto}`} aberto={aberto === "editar"} mudar={fechar} quadroId={quadro.id} lead={{ ...lead, mensagem, nota }} />
      <DialogoDeValor lead={aberto === "valor" ? lead : undefined} fechar={fechar} />
      <Confirmar aberto={aberto === "excluir"} fechar={fechar} titulo={`Excluir ${lead.nome}?`} acao="Excluir lead"
        texto="O histórico vai junto e não dá para desfazer. Se a pessoa pediu para sair, use Não contatar, para não chamar de novo sem querer."
        confirmar={async () => { const r = await excluirLead(lead.id); if (!r.ok) { toast.error(r.erro); return; } toast("Lead excluído"); router.replace(`/boards/${quadro.id}`); }} />
      <Confirmar aberto={aberto === "liberar"} fechar={fechar} titulo="Essa pessoa pediu para não ser contatada" acao="Ela me procurou"
        texto="Só libere se ela procurou você de novo. O lead volta em Respondeu." confirmar={async () => levar("respondeu")} />
    </>
  );
}

function Valor({ nome, valor }: { nome: string; valor: React.ReactNode }) {
  return <div><dt className="text-sm text-muted-foreground">{nome}</dt><dd className="text-xl font-semibold">{valor}</dd></div>;
}
