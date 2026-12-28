# Krabbo

- Regras do funil em `lib/leads.ts` e números do painel em `lib/numeros.ts`: puros e testados. Tudo que muda um lead passa por `lib/mudancas.ts`, usado pelas telas (`app/actions.ts`) e pelo MCP (`lib/mcp/servidor.ts`).
- Toda página e action começa por `exigirUsuario()`, e toda consulta filtra pelo usuário.
- `db/index.ts`: com `DATABASE_URL` é Neon; sem ela, PGlite em `data/postgres`. Só um processo pode abrir essa pasta: com o `npm run dev` ligado, teste em outra porta com `KRABBO_BANCO` apontando para uma pasta temporária. O build não pode abrir o banco.
- Mudou `db/schema.ts`? `npm run db:gerar -- --name x` cria a migração. Local aplica ao reiniciar; Neon, com `npm run db:migrar`.
- `data/leads.json` e `data/postgres` têm contatos reais e ficam fora do Git.
- O Krabbo nunca envia mensagem: abre o WhatsApp e a pessoa envia. "Não contatar" bloqueia o envio e só volta pelo app, não pelo MCP.
- O valor cobrado é sempre informado pela pessoa, nunca copiado da estimativa.
- Visual: preto com vermelho discreto, só a barra lateral é vermelho cheio, botões neutros. Vidro é `components/app/vidro.tsx` (refração, só no Chromium) mais `.vidro` no CSS. Sem formas no fundo e sem vidro dentro de vidro.
- Referência de interface: o app Controle Financeiro do Mateus. Login animado (`palco.tsx` + `cena.tsx`, o caranguejo do ícone reage ao foco e à digitação; o formulário só chama `usePalco().reagir`), troca de tela com `usePinca()` (`pinca.tsx`, no layout raiz), tema no canto direito do topo e Configurações em cartões, sem abas.
- O caminho principal para cadastrar e editar é o MCP. Importar arquivo é provisório e vai sair: não amplie.
- Textos em português do Brasil.
