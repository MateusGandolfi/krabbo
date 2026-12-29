"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { celular, haQuanto, reais } from "@/lib/formato";
import { calorDe, ETAPAS, FORA, nomeDaEtapa, type Lead } from "@/lib/leads";
import { FiltroDePrioridade } from "./filtro-de-prioridade";
import { LinkDoLead, ModalDoLead, useLeadAberto } from "./modal-do-lead";
import { Topo } from "./topo";
import { Vidro } from "./vidro";

const ETAPAS_DO_FILTRO: Record<string, string> = { "": "Todas as etapas", ...Object.fromEntries([...ETAPAS, ...FORA].map((e) => [e.id, e.nome])) };

type Props = { leads: (Lead & { quadroId: string })[]; quadros: { id: string; nome: string }[]; hoje: string; manutencao: string; noLimite: boolean };

export function TabelaDeContatos({ leads, quadros, hoje, manutencao, noLimite }: Props) {
  const { leadAberto, abrir, fechar } = useLeadAberto();
  const aberto = leads.find((l) => l.id === leadAberto);
  const [busca, setBusca] = useState("");
  const [etapa, setEtapa] = useState("");
  const [prioridade, setPrioridade] = useState("");
  const procura = busca.trim().toLowerCase();
  const digitos = procura.replace(/\D/g, "");
  const lista = leads
    .filter((l) => (!etapa || l.etapa === etapa) && (!prioridade || l.prioridade === prioridade) && (!procura || `${l.nome} ${l.area} ${l.foco}`.toLowerCase().includes(procura) || (digitos.length > 3 && l.whatsapp.includes(digitos))))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return (
    <>
      <Topo atual="Contatos">
        <Input type="search" aria-label="Buscar contato" placeholder="Nome, área ou número" className="max-sm:order-1 max-sm:w-full sm:w-56" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <Select items={ETAPAS_DO_FILTRO} value={etapa} onValueChange={(v) => setEtapa(v ?? "")}>
          <SelectTrigger aria-label="Etapa" className="max-sm:order-1 max-sm:flex-1"><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(ETAPAS_DO_FILTRO).map(([id, nome]) => <SelectItem key={id} value={id}>{nome}</SelectItem>)}</SelectContent>
        </Select>
        <FiltroDePrioridade valor={prioridade} mudar={setPrioridade} className="max-sm:flex-1" />
      </Topo>
      <main>
        <Vidro className="overflow-hidden p-2 sm:p-3">
          {lista.length === 0 ? <p className="p-4 text-muted-foreground">{leads.length ? "Nenhum contato com esse filtro." : "Os leads dos seus boards aparecem aqui."}</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>Nome</TableHead><TableHead>Etapa</TableHead><TableHead className="max-lg:hidden">Prioridade</TableHead><TableHead className="max-lg:hidden">Board</TableHead><TableHead className="max-md:hidden">WhatsApp</TableHead><TableHead className="max-md:hidden">Última conversa</TableHead><TableHead className="text-right max-sm:hidden">Valor</TableHead></TableRow></TableHeader>
              <TableBody>
                {lista.map((l) => {
                  const calor = calorDe(l, hoje);
                  return (
                    <TableRow key={l.id} className="relative">
                      <TableCell className="py-3 whitespace-normal"><LinkDoLead id={l.id} abrir={abrir} className="font-medium after:absolute after:inset-0">{l.nome}</LinkDoLead><span className="block text-muted-foreground">{l.foco || l.area}</span></TableCell>
                      <TableCell>{nomeDaEtapa(l.etapa)}</TableCell>
                      <TableCell className="max-lg:hidden">{l.prioridade}</TableCell>
                      <TableCell className="max-lg:hidden">{quadros.find((q) => q.id === l.quadroId)?.nome}</TableCell>
                      <TableCell className="tabular-nums max-md:hidden">{celular(l.whatsapp) || "Sem número"}</TableCell>
                      <TableCell className="max-md:hidden">{calor ? haQuanto(calor.dias) : ""}</TableCell>
                      <TableCell className="text-right tabular-nums max-sm:hidden">{l.cobrado ?? l.preco ? reais(l.cobrado ?? l.preco) : ""}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Vidro>
      </main>
      <ModalDoLead lead={aberto} quadroId={aberto?.quadroId ?? ""} quadros={quadros} manutencao={manutencao} hoje={hoje} noLimite={noLimite} fechar={fechar} />
    </>
  );
}
