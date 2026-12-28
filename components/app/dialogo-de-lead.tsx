"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { criarLead, editarLead } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { lerValor } from "@/lib/formato";
import { camposSchema, foiFechado, leadVazio, normalizarWhatsApp, type Lead } from "@/lib/leads";
import { Campo } from "./campo";

const TEXTOS = [["achado", "O que encontrei", 1000], ["oferta", "O que oferecer", 1000], ["confirmar", "Confirme antes", 1000], ["conserto", "Só o conserto", 500]] as const;
const PRIORIDADES = { A: "A, chamar primeiro", B: "B, confirmar algo antes", C: "C, reserva" };
const dinheiro = (n: number | null) => (n ? n.toLocaleString("pt-BR") : "");

export function DialogoDeLead({ aberto, mudar, quadroId, lead, areas = [] }: { aberto: boolean; mudar: (a: boolean) => void; quadroId: string; lead?: Lead; areas?: string[] }) {
  const router = useRouter();
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  const l = lead ?? leadVazio;
  return (
    <Dialog open={aberto} onOpenChange={(a) => { setErro(""); mudar(a); }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogTitle>{lead ? "Editar lead" : "Novo lead"}</DialogTitle>
        <form noValidate className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          const t = (nome: string) => String(d.get(nome) ?? "").trim();
          const [preco, minimo, cobrado] = ["preco", "minimo", "cobrado"].map((n) => lerValor(t(n)));
          if (![preco, minimo, cobrado].every(Number.isFinite)) return setErro("Confira os valores em reais.");
          const lido = camposSchema.safeParse({
            nome: t("nome"), area: t("area"), foco: t("foco"), prioridade: t("prioridade"), whatsapp: normalizarWhatsApp(t("whatsapp")),
            telefone: t("telefone"), endereco: t("endereco"), achado: t("achado"), oferta: t("oferta"), confirmar: t("confirmar"), conserto: t("conserto"),
            preco, minimo, cobrado: t("cobrado") ? cobrado : null, fontes: t("fontes").split(/\s+/).filter(Boolean),
            mensagem: lead ? l.mensagem : t("mensagem"), nota: l.nota,
          });
          if (!lido.success) return setErro(lido.error.issues[0].message);
          iniciar(async () => {
            const r = lead ? await editarLead(lead.id, lido.data) : await criarLead(quadroId, lido.data);
            if (!r.ok) return setErro(r.erro);
            setErro("");
            toast(lead ? "Lead atualizado" : `${lido.data.nome} entrou no board`);
            mudar(false);
            router.refresh();
          });
        }}>
          <Campo rotulo="Nome" id="nome" defaultValue={l.nome} maxLength={120} autoComplete="off" />
          <Campo rotulo="Área" id="area" defaultValue={l.area} maxLength={60} list="areas" autoComplete="off" />
          <datalist id="areas">{areas.map((a) => <option key={a} value={a} />)}</datalist>
          <Campo rotulo="O que faz" id="foco" defaultValue={l.foco} maxLength={160} autoComplete="off" />
          <Campo rotulo="Prioridade" id="prioridade">
            <Select name="prioridade" items={PRIORIDADES} defaultValue={l.prioridade}>
              <SelectTrigger id="prioridade" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{Object.entries(PRIORIDADES).map(([id, nome]) => <SelectItem key={id} value={id}>{nome}</SelectItem>)}</SelectContent>
            </Select>
          </Campo>
          <Campo rotulo="WhatsApp com DDD" id="whatsapp" type="tel" defaultValue={l.whatsapp} autoComplete="off" />
          <Campo rotulo="Outro telefone" id="telefone" type="tel" defaultValue={l.telefone} maxLength={80} autoComplete="off" />
          <Campo rotulo="Preço estimado (R$)" id="preco" inputMode="decimal" defaultValue={dinheiro(l.preco)} autoComplete="off" />
          <Campo rotulo="Mínimo (R$)" id="minimo" inputMode="decimal" defaultValue={dinheiro(l.minimo)} autoComplete="off" />
          {foiFechado(l.etapa) && <Campo rotulo="Valor cobrado (R$)" id="cobrado" inputMode="decimal" defaultValue={l.cobrado?.toLocaleString("pt-BR")} autoComplete="off" className="sm:col-span-2" />}
          <Campo rotulo="Endereço" id="endereco" defaultValue={l.endereco} maxLength={200} autoComplete="off" className="sm:col-span-2" />
          {TEXTOS.map(([nome, rotulo, max]) => <Campo key={nome} rotulo={rotulo} id={nome}><Textarea id={nome} name={nome} defaultValue={l[nome]} maxLength={max} /></Campo>)}
          {!lead && <Campo rotulo="Primeira mensagem" id="mensagem" className="sm:col-span-2"><Textarea id="mensagem" name="mensagem" maxLength={2000} /></Campo>}
          <Campo rotulo="Fontes, um link por linha" id="fontes" className="sm:col-span-2"><Textarea id="fontes" name="fontes" defaultValue={l.fontes.join("\n")} /></Campo>
          <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
            <Button type="submit" disabled={salvando}>{lead ? "Salvar" : "Criar lead"}</Button>
            <Button type="button" variant="outline" onClick={() => mudar(false)}>Cancelar</Button>
            {erro && <p role="alert" className="text-sm font-medium">{erro}</p>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
