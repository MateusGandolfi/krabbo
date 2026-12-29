"use client";

import { Database, ExternalLink, KeyRound, LogOut, MessageCircle, Send, Trash2, User, UserX, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { desconectar, importarLeads, salvarAjustes } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { conta, explicar } from "@/lib/auth-client";
import { plural } from "@/lib/formato";
import type { Ajustes } from "@/lib/leads";
import { Campo } from "./campo";
import { CampoDeSenha } from "./campo-de-senha";
import { ChatGPTIcon, ClaudeIcon } from "./icones-de-marca";
import { Vidro } from "./vidro";

type Props = { usuario: { nome: string; email: string }; ajustes: Ajustes; quadros: { id: string; nome: string }[]; endereco: string; conexoes: { id: string; nome: string; usadoEm: Date | null }[] };

export function Configuracoes({ usuario, ajustes, quadros, endereco, conexoes }: Props) {
  const router = useRouter();
  return (
    <main className="flex min-h-[calc(100dvh-5.5rem)] flex-col">
      <div className="gap-3 *:mb-3 *:break-inside-avoid lg:columns-2 2xl:columns-3">
        <Conectar endereco={endereco} conexoes={conexoes} />
        <Perfil usuario={usuario} />
        <Envios ajustes={ajustes} />
        <Bloco id="dados" icone={Database} titulo="Dados">
          <Importar quadros={quadros} />
          <div className="flex items-center justify-between gap-4 border-t pt-4">
            <p className="text-sm text-muted-foreground">Uma cópia de todos os seus leads.</p>
            <a href="/api/exportar" download className={buttonVariants({ variant: "outline" })}>Baixar arquivo</a>
          </div>
        </Bloco>
        <Bloco icone={KeyRound} titulo="Senha" acao={<TrocarSenha />} />
        <Bloco icone={UserX} titulo="Excluir conta" acao={<ExcluirConta />} />
      </div>
      <Button variant="outline" className="mt-auto mb-2 w-fit" onClick={async () => { await conta.signOut(); router.replace("/entrar"); router.refresh(); }}><LogOut /> Sair</Button>
    </main>
  );
}

function Bloco({ id, icone: Icone, titulo, texto, acao, children }: { id?: string; icone: LucideIcon; titulo: string; texto?: string; acao?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Vidro id={id} className="grid scroll-mt-24 content-start gap-4 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-4"><h2 className="flex items-center gap-2.5 text-base font-semibold"><Icone className="size-4.5 text-muted-foreground" aria-hidden />{titulo}</h2>{acao}</div>
      {texto && <p className="-mt-2 text-sm text-muted-foreground">{texto}</p>}
      {children}
    </Vidro>
  );
}

function Formulario({ enviar, botao, perigo, bloqueado, children }: { enviar: (d: FormData, form: HTMLFormElement) => Promise<string | void>; botao: string; perigo?: boolean; bloqueado?: boolean; children: React.ReactNode }) {
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const d = new FormData(form); iniciar(async () => setErro((await enviar(d, form)) ?? "")); }}>
      {children}
      {erro && <p role="alert" className="text-sm font-medium">{erro}</p>}
      <Button type="submit" variant={perigo ? "destructive" : "default"} className="w-fit" disabled={salvando || bloqueado}>{perigo && <Trash2 />}{botao}</Button>
    </form>
  );
}

function Perfil({ usuario }: { usuario: Props["usuario"] }) {
  const router = useRouter();
  return (
    <Bloco icone={User} titulo="Perfil">
      <Formulario botao="Salvar nome" enviar={async (d) => {
        const name = String(d.get("nome")).trim();
        if (!name) return "Diga como quer ser chamado.";
        const { error } = await conta.updateUser({ name });
        if (error) return explicar(error);
        toast("Nome atualizado");
        router.refresh();
      }}>
        <Campo rotulo="Nome" id="nome" defaultValue={usuario.nome} maxLength={60} autoComplete="name" />
        <Campo rotulo="E-mail" id="email" defaultValue={usuario.email} disabled />
      </Formulario>
    </Bloco>
  );
}

function TrocarSenha() {
  const [aberto, setAberto] = useState(false);
  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <Button variant="outline" onClick={() => setAberto(true)}>Trocar</Button>
      <DialogContent>
        <DialogTitle>Trocar senha</DialogTitle>
        <DialogDescription>As outras sessões abertas são encerradas.</DialogDescription>
        <Formulario botao="Trocar senha" enviar={async (d) => {
          const nova = String(d.get("nova"));
          if (nova.length < 8) return "A senha precisa de pelo menos 8 caracteres.";
          const { error } = await conta.changePassword({ currentPassword: String(d.get("atual")), newPassword: nova, revokeOtherSessions: true });
          if (error) return explicar(error);
          setAberto(false);
          toast("Senha trocada");
        }}>
          <CampoDeSenha rotulo="Senha atual" id="atual" autoComplete="current-password" />
          <CampoDeSenha rotulo="Senha nova, com 8 caracteres ou mais" id="nova" autoComplete="new-password" />
        </Formulario>
      </DialogContent>
    </Dialog>
  );
}

function ExcluirConta() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [ciente, setCiente] = useState(false);
  return (
    <Dialog open={aberto} onOpenChange={(a) => { setAberto(a); setCiente(false); }}>
      <Button variant="destructive" onClick={() => setAberto(true)}><Trash2 /> Excluir</Button>
      <DialogContent>
        <DialogTitle>Excluir a sua conta?</DialogTitle>
        <DialogDescription>Apaga a conta, os boards, os leads e o histórico. Não dá para desfazer. Se quiser guardar uma cópia, baixe o arquivo em Dados antes.</DialogDescription>
        <Formulario perigo bloqueado={!ciente} botao="Excluir minha conta" enviar={async (d) => {
          const password = String(d.get("confirmar-senha"));
          if (!password) return "Digite a sua senha para confirmar.";
          const { error } = await conta.deleteUser({ password });
          if (error) return error.code === "INVALID_PASSWORD" ? "A senha não confere." : explicar(error);
          router.replace("/entrar");
          router.refresh();
        }}>
          <CampoDeSenha rotulo="Sua senha" id="confirmar-senha" autoComplete="current-password" />
          <label className="flex items-start gap-2.5 text-sm"><input type="checkbox" checked={ciente} onChange={(e) => setCiente(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-destructive" />Confirmo que quero apagar tudo e sei que não tem volta.</label>
        </Formulario>
      </DialogContent>
    </Dialog>
  );
}

function Envios({ ajustes }: { ajustes: Ajustes }) {
  return (
    <Bloco icone={Send} titulo="Envios" texto="Poucos contatos por dia, um a um, evitam que o WhatsApp marque o seu número como spam.">
      <Formulario botao="Salvar" enviar={async (d) => {
        const r = await salvarAjustes({ limiteDia: Number(d.get("limite")), manutencao: String(d.get("manutencao")) });
        if (!r.ok) return r.erro;
        toast("Configurações salvas");
      }}>
        <Campo rotulo="Primeiros contatos por dia" id="limite" type="number" min={1} max={50} defaultValue={ajustes.limiteDia} className="max-w-52" />
        <Campo rotulo="Manutenção que você oferece" id="manutencao" defaultValue={ajustes.manutencao} maxLength={300} placeholder="Ex.: R$ 120 por mês, opcional" />
      </Formulario>
    </Bloco>
  );
}

function Conectar({ endereco, conexoes }: Pick<Props, "endereco" | "conexoes">) {
  const local = /^http:\/\/(localhost|127\.)/.test(endereco);
  const comando = `claude mcp add --transport http krabbo ${endereco}`;
  // O Claude aceita nome e endereço no link; o ChatGPT não, então lá é colar.
  const noClaude = `https://claude.ai/customize/connectors?${new URLSearchParams({ modal: "add-custom-connector", connectorName: "Krabbo", connectorUrl: endereco })}`;
  const copiar = (texto: string, aviso = "Copiado") => navigator.clipboard.writeText(texto).then(() => toast(aviso), () => toast.error("Não consegui copiar. Selecione o texto e copie na mão."));
  return (
    <Bloco id="mcp" icone={MessageCircle} titulo="MCP" texto="Cuide dos leads conversando: cadastre por print, pergunte quem precisa de retorno, mude etapas e organize os boards. O envio das mensagens continua sendo seu.">
      <div className="flex flex-wrap gap-2">
        <a href={noClaude} target="_blank" rel="noreferrer" className={buttonVariants()}><ClaudeIcon />Conectar ao Claude<ExternalLink /></a>
        <a href="https://chatgpt.com/#settings/Connectors" target="_blank" rel="noreferrer" onClick={() => void copiar(endereco, "Endereço copiado. Cole no ChatGPT.")} className={buttonVariants({ variant: "outline" })}><ChatGPTIcon />Conectar ao ChatGPT<ExternalLink /></a>
      </div>
      <p className="text-sm text-muted-foreground">
        {local ? "Estes botões só funcionam com o Krabbo publicado: o Claude e o ChatGPT não enxergam o seu computador. Até lá, use o Claude Code, logo abaixo."
          : "No Claude, confirme e entre com a sua conta do Krabbo. No ChatGPT, ligue o modo de desenvolvedor, crie um conector e cole o endereço."}
      </p>
      <Campo rotulo="Endereço do MCP" id="endereco"><div className="flex gap-2"><Input id="endereco" readOnly value={endereco} onFocus={(e) => e.target.select()} /><Button variant="outline" onClick={() => copiar(endereco)}>Copiar</Button></div></Campo>
      <div className="grid gap-2 text-sm">
        <p>No Claude Code, cole no terminal e depois use /mcp para entrar:</p>
        <div className="flex items-center gap-2"><code className="min-w-0 flex-1 rounded-lg bg-(--campo) p-2.5 text-xs break-all">{comando}</code><Button variant="outline" onClick={() => copiar(comando)}>Copiar</Button></div>
      </div>
      <Conexoes conexoes={conexoes} />
    </Bloco>
  );
}

function Conexoes({ conexoes }: Pick<Props, "conexoes">) {
  const [indo, iniciar] = useTransition();
  if (!conexoes.length) return null;
  return (
    <ul className="divide-y border-t">
      {conexoes.map((c) => (
        <li key={c.id} className="flex items-center gap-3 py-3 last:pb-0">
          {/chatgpt|openai/i.test(c.nome) ? <ChatGPTIcon className="size-5 shrink-0" /> : <ClaudeIcon className="size-5 shrink-0" />}
          <span className="flex-1"><b className="font-medium">{c.nome}</b><span className="block text-sm text-muted-foreground">{c.usadoEm ? `Usado em ${c.usadoEm.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}` : "Ainda não usado"}</span></span>
          <Button variant="outline" disabled={indo} onClick={() => iniciar(async () => { const r = await desconectar(c.id); if (r.ok) toast(`${c.nome} desconectado`); else toast.error(r.erro); })}>Desconectar</Button>
        </li>
      ))}
    </ul>
  );
}

function Importar({ quadros }: { quadros: Props["quadros"] }) {
  const [quadroId, setQuadroId] = useState(quadros[0]?.id ?? "");
  const itens = Object.fromEntries(quadros.map((q) => [q.id, q.nome]));
  if (!quadros.length) return <p className="text-sm text-muted-foreground">Crie um board antes de importar.</p>;
  return (
      <Formulario botao="Importar leads" enviar={async (d, form) => {
        const arquivo = d.get("arquivo") as File;
        if (!arquivo?.size) return "Escolha o arquivo.";
        if (arquivo.size > 900_000) return "O arquivo passa de 900 KB.";
        const r = await importarLeads(quadroId, await arquivo.text());
        if (!r.ok) return r.erro;
        form.reset();
        toast(r.quantos ? `${plural(r.quantos, "lead importado", "leads importados")}` : "Todos já estavam cadastrados");
      }}>
        <Campo rotulo="Arquivo" id="arquivo" type="file" accept=".json,application/json" className="[&_input]:h-auto [&_input]:py-1.5" />
        <Campo rotulo="Board" id="board">
          <Select items={itens} value={quadroId} onValueChange={(v) => setQuadroId(v ?? "")}>
            <SelectTrigger id="board" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{quadros.map((q) => <SelectItem key={q.id} value={q.id}>{q.nome}</SelectItem>)}</SelectContent>
          </Select>
        </Campo>
      </Formulario>
  );
}
