"use client";

import { ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { desconectar, importarLeads, salvarAjustes } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { conta, explicar } from "@/lib/auth-client";
import { plural } from "@/lib/formato";
import type { Ajustes } from "@/lib/leads";
import { cn } from "@/lib/utils";
import { Campo } from "./campo";
import { ChatGPTIcon, ClaudeIcon } from "./icones-de-marca";
import { Vidro } from "./vidro";

type Props = { abaInicial: string; claro: boolean; usuario: { nome: string; email: string }; ajustes: Ajustes; quadros: { id: string; nome: string }[]; endereco: string; conexoes: { id: string; nome: string; usadoEm: Date | null }[] };

export function Configuracoes({ abaInicial, claro, usuario, ajustes, quadros, endereco, conexoes }: Props) {
  return (
    <main>
      <Tabs defaultValue={abaInicial} className="gap-3">
        <Vidro className="w-fit max-w-full overflow-x-auto p-1.5"><TabsList variant="line" className="gap-1"><TabsTrigger value="conta" className="px-3">Conta</TabsTrigger><TabsTrigger value="envios" className="px-3">Envios</TabsTrigger><TabsTrigger value="aparencia" className="px-3">Aparência</TabsTrigger><TabsTrigger value="conectar" className="px-3">MCP</TabsTrigger><TabsTrigger value="dados" className="px-3">Dados</TabsTrigger></TabsList></Vidro>
        <TabsContent value="conta" className="grid items-start gap-3 lg:grid-cols-2"><Perfil usuario={usuario} /><Senha /><ExcluirConta /></TabsContent>
        <TabsContent value="envios" className="grid gap-3 lg:grid-cols-2"><Envios ajustes={ajustes} /></TabsContent>
        <TabsContent value="aparencia" className="grid gap-3 lg:grid-cols-2"><Aparencia claro={claro} /></TabsContent>
        <TabsContent value="conectar" className="grid items-start gap-3 lg:grid-cols-2"><Conectar endereco={endereco} /><Conexoes conexoes={conexoes} /></TabsContent>
        <TabsContent value="dados" className="grid items-start gap-3 lg:grid-cols-2"><Importar quadros={quadros} />
          <Bloco titulo="Exportar" texto="Baixa todos os seus leads em um arquivo que o Krabbo sabe ler de volta."><a href="/api/exportar" download className={cn(buttonVariants({ variant: "outline" }), "w-fit")}>Baixar arquivo</a></Bloco>
        </TabsContent>
      </Tabs>
    </main>
  );
}

function Bloco({ titulo, texto, children }: { titulo: string; texto?: string; children: React.ReactNode }) {
  return <Vidro className="grid content-start gap-4 p-5 sm:p-6"><div><h2 className="text-base font-semibold">{titulo}</h2>{texto && <p className="mt-1 text-sm text-muted-foreground">{texto}</p>}</div>{children}</Vidro>;
}

function Formulario({ enviar, botao, children }: { enviar: (d: FormData, form: HTMLFormElement) => Promise<string | void>; botao: string; children: React.ReactNode }) {
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const d = new FormData(form); iniciar(async () => setErro((await enviar(d, form)) ?? "")); }}>
      {children}
      {erro && <p role="alert" className="text-sm font-medium">{erro}</p>}
      <Button type="submit" className="w-fit" disabled={salvando}>{botao}</Button>
    </form>
  );
}

function Perfil({ usuario }: { usuario: Props["usuario"] }) {
  const router = useRouter();
  return (
    <Bloco titulo="Perfil">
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

function Senha() {
  return (
    <Bloco titulo="Senha" texto="Trocar a senha encerra as outras sessões abertas.">
      <Formulario botao="Trocar senha" enviar={async (d, form) => {
        const nova = String(d.get("nova"));
        if (nova.length < 8) return "A senha precisa de pelo menos 8 caracteres.";
        const { error } = await conta.changePassword({ currentPassword: String(d.get("atual")), newPassword: nova, revokeOtherSessions: true });
        if (error) return explicar(error);
        form.reset();
        toast("Senha trocada");
      }}>
        <Campo rotulo="Senha atual" id="atual" type="password" autoComplete="current-password" maxLength={128} />
        <Campo rotulo="Senha nova, com 8 caracteres ou mais" id="nova" type="password" autoComplete="new-password" maxLength={128} />
      </Formulario>
    </Bloco>
  );
}

function ExcluirConta() {
  const router = useRouter();
  return (
    <Bloco titulo="Excluir conta" texto="Apaga a conta, os boards, os leads e o histórico. Não dá para desfazer. Se quiser guardar uma cópia, exporte antes em Dados.">
      <Formulario botao="Excluir minha conta" enviar={async (d) => {
        const password = String(d.get("confirmar-senha"));
        if (!password) return "Digite a sua senha para confirmar.";
        const { error } = await conta.deleteUser({ password });
        if (error) return error.code === "INVALID_PASSWORD" ? "A senha não confere." : explicar(error);
        router.replace("/entrar");
        router.refresh();
      }}>
        <Campo rotulo="Sua senha" id="confirmar-senha" type="password" autoComplete="current-password" maxLength={128} />
      </Formulario>
    </Bloco>
  );
}

function Envios({ ajustes }: { ajustes: Ajustes }) {
  return (
    <Bloco titulo="Envios" texto="Poucos contatos por dia, um a um, evitam que o WhatsApp marque o seu número como spam.">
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

function Aparencia({ claro }: { claro: boolean }) {
  const router = useRouter();
  const escolher = (tema: "claro" | "escuro") => {
    document.cookie = `tema=${tema}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  return (
    <Bloco titulo="Tema">
      <div role="group" aria-label="Tema" className="flex flex-wrap gap-2">
        <Button variant={claro ? "outline" : "default"} aria-pressed={!claro} onClick={() => escolher("escuro")}>Escuro</Button>
        <Button variant={claro ? "default" : "outline"} aria-pressed={claro} onClick={() => escolher("claro")}>Claro</Button>
      </div>
    </Bloco>
  );
}

function Conectar({ endereco }: { endereco: string }) {
  const local = /^http:\/\/(localhost|127\.)/.test(endereco);
  const comando = `claude mcp add --transport http krabbo ${endereco}`;
  // O Claude aceita nome e endereço no link; o ChatGPT não, então lá é colar.
  const noClaude = `https://claude.ai/customize/connectors?${new URLSearchParams({ modal: "add-custom-connector", connectorName: "Krabbo", connectorUrl: endereco })}`;
  const copiar = (texto: string, aviso = "Copiado") => navigator.clipboard.writeText(texto).then(() => toast(aviso), () => toast.error("Não consegui copiar. Selecione o texto e copie na mão."));
  return (
    <Bloco titulo="MCP" texto="Cuide dos leads conversando: cadastre por print, pergunte quem precisa de retorno, mude etapas e organize os boards. O envio das mensagens continua sendo seu.">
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
    </Bloco>
  );
}

function Conexoes({ conexoes }: { conexoes: Props["conexoes"] }) {
  const [indo, iniciar] = useTransition();
  return (
    <Bloco titulo="Conectados">
      {conexoes.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum aplicativo conectado.</p> : (
        <ul className="grid gap-3">
          {conexoes.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3">
              {/chatgpt|openai/i.test(c.nome) ? <ChatGPTIcon className="size-5 shrink-0" /> : <ClaudeIcon className="size-5 shrink-0" />}
              <span className="flex-1"><b className="font-medium">{c.nome}</b><span className="block text-sm text-muted-foreground">{c.usadoEm ? `Usado em ${c.usadoEm.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}` : "Ainda não usado"}</span></span>
              <Button variant="outline" disabled={indo} onClick={() => iniciar(async () => { const r = await desconectar(c.id); if (r.ok) toast(`${c.nome} desconectado`); else toast.error(r.erro); })}>Desconectar</Button>
            </li>
          ))}
        </ul>
      )}
    </Bloco>
  );
}

function Importar({ quadros }: { quadros: Props["quadros"] }) {
  const [quadroId, setQuadroId] = useState(quadros[0]?.id ?? "");
  const itens = Object.fromEntries(quadros.map((q) => [q.id, q.nome]));
  if (!quadros.length) return <Bloco titulo="Importar" texto="Crie um board antes de importar."><span /></Bloco>;
  return (
    <Bloco titulo="Importar" texto="Aceita o arquivo .json do Krabbo. Quem já está cadastrado não entra de novo.">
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
    </Bloco>
  );
}
