<div align="center">

<img src="app/icon.svg" width="96" alt="">

# Krabbo

**Funil de leads para quem trabalha por conta.**<br>
Do primeiro "oi" à entrega, sem perder ninguém no caminho.

![Next.js](https://img.shields.io/badge/Next.js_16-111?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-111?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-111?logo=typescript&logoColor=3178c6)
![Tailwind](https://img.shields.io/badge/Tailwind_4-111?logo=tailwindcss&logoColor=38bdf8)
![Postgres](https://img.shields.io/badge/Postgres-111?logo=postgresql&logoColor=9cc4e4)

<img src="docs/inicio.png" alt="Painel com leads sem retorno, em proposta, fechados e entregues, e o gráfico de estimado e cobrado">

</div>

## Por que existe

Comecei a oferecer sites para negócios da minha cidade e me perdi em uma semana: quem eu já chamei, quem respondeu, quanto pensei em cobrar e quanto cobrei de fato. O Krabbo responde a isso em uma tela.

## O que faz

- **Board em kanban.** Seis etapas, de "Para enviar" a "Entregue". Arrasta com mouse, toque ou teclado, e dá para desfazer.
- **Leads que esfriam.** Cada cartão tem uma barra que esvazia conforme os dias passam sem conversa. O filtro "Retornar" mostra quem está esperando.
- **Estimado contra cobrado.** Ao fechar, o Krabbo pergunta por quanto foi e compara com a estimativa, mês a mês.
- **Mensagem pronta, envio humano.** Abre o WhatsApp com o texto escrito. Quem envia é você, com um limite por dia para não virar spam.
- **Respeita o não.** Quem pediu para não ser contatado sai do board e tem o envio bloqueado.
- **Conversa com o Claude e o ChatGPT.** Um servidor MCP próprio deixa perguntar "quem precisa de retorno?" cadastrar leads a partir de um print ou organizar os boards. Conecta em um clique, em Configurações → MCP.

<table>
<tr>
<td><img src="docs/board.png" alt="Board com os leads em colunas por etapa"></td>
<td><img src="docs/lead.png" alt="Página de um lead com mensagem, conversas e anotações"></td>
</tr>
<tr>
<td align="center">Board</td>
<td align="center">Página do lead</td>
</tr>
</table>

<img src="docs/login.png" alt="Login com o caranguejo do Krabbo ao lado do formulário">

No login, o caranguejo acompanha o que você digita, tampa os olhos com as garras na hora da senha e espia se você mandar mostrar. A troca de tela é uma pinça que fecha e abre.

## Por dentro

| | |
|---|---|
| **Interface** | Next.js 16 (App Router e Server Actions), React 19, Tailwind 4, shadcn sobre Base UI |
| **Dados** | Drizzle com Postgres: Neon em produção e PGlite no computador, sem instalar nada |
| **Login** | Better Auth com e-mail e senha, sessões no banco e limite de tentativas |
| **MCP** | OAuth 2.1 com PKCE, cadastro dinâmico de clientes e tokens guardados só como hash |

Alguns detalhes de que gosto:

- **O vidro refrata de verdade.** [`vidro.tsx`](components/app/vidro.tsx) calcula, para o tamanho de cada painel, um mapa de deslocamento que entorta o que passa atrás da borda, como em um vidro grosso. Onde o navegador não aceita esse filtro, fica o desfoque comum.
- **Uma regra, dois caminhos.** A tela e o MCP mudam um lead pelas mesmas funções ([`mudancas.ts`](lib/mudancas.ts)), então o Claude não consegue fazer o que o app não permite.
- **Gráficos sem biblioteca.** SVG e CSS, com os valores acessíveis por teclado.
- **Regras puras e testadas.** O funil e os números do painel não dependem de banco nem de tela.

## Rodar no seu computador

Precisa do Node 22 ou mais novo.

```bash
npm install
cp .env.example .env.local   # preencha BETTER_AUTH_SECRET
npm run dev                  # http://localhost:3100
```

Crie uma conta e clique em **Usar exemplos** para ver o Krabbo com contatos fictícios.

<details>
<summary><b>Usar com o Neon e publicar na Vercel</b></summary>

1. Crie um banco no [Neon](https://neon.tech) e coloque o endereço em `DATABASE_URL`, no `.env.local`.
2. Rode `npm run db:migrar` para criar as tabelas.
3. Na Vercel, importe o repositório e cadastre `DATABASE_URL`, `BETTER_AUTH_SECRET` e `BETTER_AUTH_URL` (o endereço do site).

</details>

<details>
<summary><b>Outros comandos</b></summary>

```bash
npm test                        # regras do funil e números
npm run typecheck
npm run lint
npm run db:gerar -- --name x    # nova migração depois de mudar db/schema.ts
```

</details>

---

Feito por [Mateus Gandolfi](https://mateus-gandolfi.vercel.app). Os contatos das imagens são fictícios.
