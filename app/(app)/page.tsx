import { FileText, Handshake, MessageCircleOff, PackageCheck, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { FiltroDeBoard } from "@/components/app/filtro-de-board";
import { ComecarBoard } from "@/components/app/comecar-board";
import { GraficoDeValores } from "@/components/app/grafico-de-valores";
import { Topo } from "@/components/app/topo";
import { Vidro } from "@/components/app/vidro";
import { buscarAjustes, buscarLeads, buscarQuadros, exigirUsuario, type LeadNoQuadro } from "@/lib/dados";
import { dataCurta, haQuanto, plural, reais } from "@/lib/formato";
import { ETAPAS, foiFechado, hojeEmSaoPaulo, nomeDaEtapa } from "@/lib/leads";
import { acumuladoPorMes, enviosPorDia, resumir } from "@/lib/numeros";

export const metadata: Metadata = { title: "Início" };

export default async function Pagina({ searchParams }: { searchParams: Promise<{ board?: string }> }) {
  const usuario = await exigirUsuario();
  const [{ board }, quadros, todos, ajustes] = await Promise.all([searchParams, buscarQuadros(usuario.id), buscarLeads(usuario.id), buscarAjustes(usuario.id)]);
  const escolhido = quadros.find((q) => q.id === board)?.id;
  const leads = escolhido ? todos.filter((l) => l.quadroId === escolhido) : todos;
  const hoje = hojeEmSaoPaulo();
  const r = resumir(leads, hoje);
  const enviadosHoje = enviosPorDia(todos, hoje, 1)[0].envios;
  const noFunil = leads.filter((l) => ETAPAS.some((e) => e.id === l.etapa));

  return (
    <>
      <Topo atual="Início">
        <p className="mr-2 text-sm text-muted-foreground max-sm:hidden">Contatos hoje: <b className="font-semibold text-foreground">{enviadosHoje} de {ajustes.limiteDia}</b></p>
        {quadros.length > 1 && <FiltroDeBoard quadros={quadros} atual={escolhido ?? ""} />}
      </Topo>
      {todos.length === 0 ? (
        <Vidro className="grid flex-1 place-items-center p-8"><ComecarBoard quadroId={quadros[0]?.id} /></Vidro>
      ) : (
        <main className="grid grid-cols-2 content-start gap-3 lg:grid-cols-12">
          <Numero icone={MessageCircleOff} nome="Sem retorno" valor={r.semRetorno} detalhe={`de ${plural(r.contatados, "contatado", "contatados")}`} />
          <Numero icone={FileText} nome="Em proposta" valor={reais(r.emProposta)} detalhe={plural(leads.filter((l) => l.etapa === "proposta").length, "aberta", "abertas")} />
          <Numero icone={Handshake} nome="Fechados" valor={r.fechados} detalhe={r.contatados ? `${Math.round((r.fechados / r.contatados) * 100)}% dos contatados` : "nenhum contato ainda"} />
          <Numero icone={PackageCheck} nome="Entregues" valor={r.entregues} detalhe={`${r.fechados - r.entregues} em andamento`} />

          <Painel titulo="Estimado e cobrado" detalhe="Soma dos fechados, nos últimos 6 meses" className="col-span-2 lg:col-span-8">
            <div className="flex flex-wrap items-end gap-x-10 gap-y-2">
              <Total cor="var(--barra-cobrado)" nome="Cobrado" valor={r.cobrado} />
              <Total cor="var(--barra-estimado)" nome="Estimado" valor={r.estimado} />
              <p className="pb-1 text-sm text-muted-foreground">
                {r.porCliente.length === 0 ? "Feche um lead e informe por quanto para começar a comparar."
                  : r.diferenca === 0 ? "Você cobrou o que estimou."
                  : `Você cobrou ${reais(Math.abs(r.diferenca))} ${r.diferenca > 0 ? "a mais" : "a menos"} do que estimou.`}
              </p>
            </div>
            <GraficoDeValores meses={acumuladoPorMes(leads, hoje, 6)} />
          </Painel>

          <Painel titulo="Leads por etapa" detalhe={plural(noFunil.length, "lead no funil", "leads no funil")} className="col-span-2 lg:col-span-4">
            <ul className="grid gap-4">
              {ETAPAS.map((e) => {
                const n = noFunil.filter((l) => l.etapa === e.id).length;
                const parte = noFunil.length ? Math.round((n / noFunil.length) * 100) : 0;
                return (
                  <li key={e.id} className="text-sm">
                    <p className="flex gap-2"><span className="mr-auto font-medium">{e.nome}</span><span className="text-muted-foreground tabular-nums">{n}</span><b className="w-10 text-right font-semibold tabular-nums">{parte}%</b></p>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full" style={{ width: `${parte}%`, background: foiFechado(e.id) ? "var(--barra-cobrado)" : "var(--barra-estimado)" }} /></span>
                  </li>
                );
              })}
            </ul>
          </Painel>

          <Painel titulo="Retornar" detalhe="Quem está há mais tempo sem conversa" className="col-span-2 lg:col-span-4">
            {r.retornar.length ? (
              <ul className="-mx-2 grid">
                {r.retornar.slice(0, 6).map(({ lead, dias }) => <Linha key={lead.id} href={linkDo(lead)} nome={lead.nome} detalhe={nomeDaEtapa(lead.etapa)} fim={haQuanto(dias)} />)}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Ninguém esperando retorno hoje.</p>}
          </Painel>

          <Painel titulo="Fechados" detalhe={r.faltaValor ? `${r.faltaValor} sem o valor cobrado, fora da soma` : "Cobrado contra estimado"} className="col-span-2 lg:col-span-4">
            {r.porCliente.length ? (
              <ul className="-mx-2 grid">
                {r.porCliente.map((l) => <Linha key={l.id} href={linkDo(l)} nome={l.nome} detalhe={`Estimado ${reais(l.preco)}`} fim={reais(l.cobrado!)} />)}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Nenhum fechado com valor informado ainda.</p>}
          </Painel>

          <Painel titulo="Últimas atividades" detalhe="O que mudou nos seus leads" className="col-span-2 lg:col-span-4">
            {r.atividade.length ? (
              <ul className="-mx-2 grid">
                {r.atividade.slice(0, 6).map((a) => <Linha key={`${a.lead.id}-${a.ordem}`} href={linkDo(a.lead)} nome={a.lead.nome} detalhe={a.texto} fim={dataCurta(a.dia)} />)}
              </ul>
            ) : <p className="text-sm text-muted-foreground">Mova um lead no board para começar o histórico.</p>}
          </Painel>
        </main>
      )}
    </>
  );
}

const linkDo = (l: object) => { const { quadroId, id } = l as LeadNoQuadro; return `/boards/${quadroId}?lead=${id}`; };

function Painel({ titulo, detalhe, className, children }: { titulo: string; detalhe: string; className?: string; children: React.ReactNode }) {
  return <Vidro className={className}><section className="p-5 sm:p-6"><h2 className="font-semibold">{titulo}</h2><p className="mb-4 text-sm text-muted-foreground">{detalhe}</p>{children}</section></Vidro>;
}
function Numero({ icone: Icone, nome, valor, detalhe }: { icone: LucideIcon; nome: string; valor: number | string; detalhe: string }) {
  return (
    <Vidro className="p-4 sm:p-6 lg:col-span-3">
      <h2 className="flex items-start justify-between gap-2 text-sm text-muted-foreground">{nome}<span className="grid size-9 place-items-center rounded-xl bg-secondary text-foreground max-sm:hidden"><Icone className="size-4" /></span></h2>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-3"><span className="text-2xl font-semibold tracking-tight sm:text-3xl">{valor}</span><span className="text-sm text-muted-foreground">{detalhe}</span></p>
    </Vidro>
  );
}
function Total({ cor, nome, valor }: { cor: string; nome: string; valor: number }) {
  return (
    <div>
      <p className="flex items-center gap-2 text-sm text-muted-foreground"><span className="size-2.5 rounded-full" style={{ background: cor }} />{nome}</p>
      <p className="text-2xl font-semibold tracking-tight">{reais(valor)}</p>
    </div>
  );
}
function Linha({ href, nome, detalhe, fim }: { href: string; nome: string; detalhe: string; fim: string }) {
  return (
    <li><Link href={href} className="flex items-center justify-between gap-4 rounded-xl px-2 py-2 hover:bg-accent">
      <span className="min-w-0"><b className="block truncate font-medium">{nome}</b><span className="block truncate text-sm text-muted-foreground">{detalhe}</span></span>
      <span className="shrink-0 text-sm font-medium tabular-nums">{fim}</span>
    </Link></li>
  );
}
