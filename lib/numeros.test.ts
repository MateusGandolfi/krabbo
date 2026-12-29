import assert from "node:assert/strict";
import { test } from "node:test";
import { leadVazio, mover, type Lead } from "./leads.ts";
import { acumuladoPorMes, enviosPorDia, resumir } from "./numeros.ts";

const novo = (id: string, preco: number): Lead => ({ ...leadVazio, id, nome: id, preco });
const enviado = mover(novo("a", 1000), "enviado", "2026-12-20");
const fechado = { ...mover(novo("b", 2000), "fechado", "2026-12-22"), cobrado: 1800 };
const entregue = { ...mover(novo("c", 1000), "entregue", "2026-12-24"), cobrado: 1500 };
const semValor = mover(novo("d", 9000), "fechado", "2026-12-25");

test("compara estimado e cobrado só de quem tem o valor", () => {
  const r = resumir([enviado, fechado, entregue, semValor, novo("e", 500)], "2026-12-28");
  assert.deepEqual([r.estimado, r.cobrado, r.diferenca, r.faltaValor], [3000, 3300, 300, 1]);
  assert.deepEqual([r.contatados, r.semRetorno, r.fechados, r.entregues], [4, 1, 3, 1]);
  assert.deepEqual(r.porCliente.map((l) => l.id), ["c", "b"]);
  assert.deepEqual(r.retornar.map((x) => [x.lead.id, x.dias]), [["a", 8]]);
});

test("sair do funil sem ter recebido mensagem não conta como contatado", () => {
  assert.equal(resumir([mover(novo("a", 1), "perdido", "2026-12-20"), mover(enviado, "perdido", "2026-12-21")], "2026-12-28").contatados, 1);
  assert.equal(resumir([mover(novo("a", 1), "bloqueado", "2026-12-20"), mover(enviado, "bloqueado", "2026-12-21")], "2026-12-28").contatados, 1);
});

test("acumulado por mês atravessa o ano e termina no total", () => {
  const antigo = { ...fechado, fechadoEm: "2026-11-30" };
  assert.deepEqual(acumuladoPorMes([antigo, { ...entregue, fechadoEm: "2027-01-02" }, semValor], "2027-01-31", 3), [
    { mes: "2026-11", fechados: 1, estimado: 2000, cobrado: 1800 },
    { mes: "2026-12", fechados: 1, estimado: 2000, cobrado: 1800 },
    { mes: "2027-01", fechados: 2, estimado: 3000, cobrado: 3300 },
  ]);
});

test("envios por dia atravessam a virada do ano", () => {
  assert.deepEqual(enviosPorDia([mover(novo("a", 1), "enviado", "2026-12-31")], "2027-01-01", 3), [
    { dia: "2026-12-30", envios: 0 }, { dia: "2026-12-31", envios: 1 }, { dia: "2027-01-01", envios: 0 },
  ]);
});
