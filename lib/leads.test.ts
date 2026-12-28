import assert from "node:assert/strict";
import { test } from "node:test";
import { calorDe, enviosEm, leadSchema, leadVazio, linkDoWhatsApp, mover, normalizarWhatsApp, podeEnviar, registrarContato, somaDe, trazerParaHoje } from "./leads.ts";

const lead = { ...leadVazio, id: "ana", nome: "Ana", whatsapp: "5517999990000", mensagem: "Oi, tudo bem?", preco: 1500 };

test("enviar conta no limite do dia, outras mudanças não", () => {
  const enviado = mover(lead, "enviado", "2026-12-28");
  assert.equal(enviosEm([enviado, mover(enviado, "respondeu", "2026-12-28")], "2026-12-28"), 2);
  assert.equal(enviosEm([mover(lead, "respondeu", "2026-12-28")], "2026-12-28"), 0);
  assert.equal(enviosEm([enviado], "2026-12-29"), 0);
});

test("esfria com os dias e volta a esquentar com um contato", () => {
  const enviado = mover(lead, "enviado", "2026-12-28");
  assert.deepEqual(calorDe(enviado, "2026-12-28"), { dias: 0, retornar: false, calor: 1 });
  assert.equal(calorDe(enviado, "2026-12-31")!.retornar, true);
  assert.equal(calorDe(enviado, "2027-02-01")!.calor, 0);
  assert.equal(calorDe(registrarContato(enviado, "Retorno", "2027-02-01"), "2027-02-01")!.dias, 0);
  assert.equal(calorDe(lead, "2026-12-28"), null);
  assert.equal(calorDe(mover(enviado, "fechado", "2026-12-29"), "2027-02-01"), null);
});

test("não contatar bloqueia o envio", () => {
  assert.equal(podeEnviar(lead), true);
  assert.equal(podeEnviar(mover(lead, "bloqueado", "2026-12-28")), false);
  assert.equal(podeEnviar({ ...lead, whatsapp: "" }), false);
});

test("mover para a mesma etapa não muda nada", () => {
  assert.equal(mover(lead, "enviar", "2026-12-28"), lead);
});

test("fechar guarda a data, entregar mantém, voltar atrás desfaz", () => {
  const fechado = { ...mover(lead, "fechado", "2026-12-28"), cobrado: 1300 };
  const entregue = mover(fechado, "entregue", "2027-01-10");
  assert.deepEqual([entregue.fechadoEm, entregue.entregueEm, entregue.cobrado], ["2026-12-28", "2027-01-10", 1300]);
  const voltou = mover(entregue, "proposta", "2027-01-11");
  assert.deepEqual([voltou.fechadoEm, voltou.entregueEm, voltou.cobrado], [null, null, null]);
});

test("exemplos andam até hoje sem mudar a distância entre as datas", () => {
  const [a, b] = trazerParaHoje([mover(lead, "enviado", "2026-01-01"), mover(lead, "fechado", "2026-01-10")], "2026-12-28");
  assert.deepEqual([a.contatoEm, a.historico[0].dia, b.fechadoEm, b.contatoEm], ["2026-12-19", "2026-12-19", "2026-12-28", null]);
});

test("arquivo da primeira versão continua valendo", () => {
  const { cobrado, fechadoEm, entregueEm, ...antigo } = lead;
  assert.deepEqual([cobrado, fechadoEm, entregueEm], [null, null, null]);
  assert.equal(leadSchema.parse(antigo).cobrado, null);
});

test("número, link e soma", () => {
  assert.equal(normalizarWhatsApp("(17) 99999-0000"), "5517999990000");
  assert.equal(normalizarWhatsApp("+55 17 99999-0000"), "5517999990000");
  assert.equal(normalizarWhatsApp("017 99999-0000"), "5517999990000");
  assert.equal(linkDoWhatsApp(lead), "https://wa.me/5517999990000?text=Oi%2C%20tudo%20bem%3F");
  assert.equal(somaDe([lead, mover(lead, "proposta", "2026-12-28")], "proposta"), 1500);
});

test("fonte que não é link da web é recusada", () => {
  assert.equal(leadSchema.safeParse({ ...lead, fontes: ["https://exemplo.com"] }).success, true);
  assert.equal(leadSchema.safeParse({ ...lead, fontes: ["javascript:alert(1)"] }).success, false);
});
