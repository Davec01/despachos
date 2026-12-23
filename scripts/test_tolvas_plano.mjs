// Feature 142: comprueba el catálogo de tolvas contra la tabla del plano 02/12/26.
// Sin dependencias nuevas: transpila lib/tolvas.ts con el `typescript` ya instalado.
// Uso: node scripts/test_tolvas_plano.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");
const raiz = path.resolve(import.meta.dirname, "..");

async function cargarTs(rel) {
  const src = fs.readFileSync(path.join(raiz, rel), "utf8");
  const js = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tolvas142-"));
  const f = path.join(dir, "m.mjs");
  fs.writeFileSync(f, js);
  const m = await import(pathToFileURL(f).href);
  fs.rmSync(dir, { recursive: true, force: true });
  return m;
}

const M = await cargarTs("lib/tolvas.ts");
const {
  TOLVAS, TOLVAS_CON_NIVEL, byId, byPlano, IDS_RETIRADOS, esTolvaAsignable,
  etiquetaTolva, tolvasParaMaterial, sqlDescuento, COLUMNAS_ESTADO_TOLVAS, TOLVAS_PARA_REGISTRO,
} = M;
const PDF = JSON.parse(fs.readFileSync(path.join(raiz, "scripts/tolvas-plano-021226.json"), "utf8"));
const MAPEO = Object.fromEntries(PDF.map(([plano, id]) => [plano, id]));

test("catálogo = fixture del plano (19 filas, en orden)", () => {
  assert.equal(TOLVAS.length, 19);
  assert.deepEqual(
    TOLVAS.map(t => [t.plano, t.id, t.volumen, t.material, t.empresa]),
    PDF
  );
});

test("11 y 15 retiradas: ausentes de TOLVAS y byId", () => {
  assert.deepEqual([...IDS_RETIRADOS], [11, 15]);
  for (const id of IDS_RETIRADOS) {
    assert.ok(!TOLVAS.some(t => t.id === id));
    assert.equal(byId[id], undefined);
  }
});

test("byPlano coincide con el mapeo (plano 5 = id 10)", () => {
  assert.equal(byPlano[5].id, 10);
  for (const [plano, id] of Object.entries(MAPEO)) assert.equal(byPlano[plano].id, id);
});

test("tolvasParaMaterial: el tanque solo para Gruesa, tampoco en el respaldo (R23, R29)", () => {
  const ids = new Set(Object.values(MAPEO));
  for (const mat of ["Arena revoque", "Arena gruesa", "Arena pega", "Recebo", "Arenilla", "Concreto", "Otro", ""]) {
    const r = tolvasParaMaterial(mat);
    assert.ok(r.length > 0);
    for (const t of r) assert.ok(ids.has(t.id));
    if (!mat.toLowerCase().includes("gruesa")) assert.ok(!r.some(t => t.plano === 19), mat);
  }
  assert.deepEqual(tolvasParaMaterial("Arena gruesa").map(t => t.plano), [11, 12, 19]);
  assert.deepEqual(tolvasParaMaterial("Arenilla").map(t => t.plano), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.equal(tolvasParaMaterial("Concreto").length, 18);
  assert.deepEqual(tolvasParaMaterial("Otro").map(t => t.id), TOLVAS_CON_NIVEL.filter(t => t.id !== 21).map(t => t.id));
});

test("el formulario de registro no ofrece el tanque 19 (R30)", () => {
  assert.equal(TOLVAS_PARA_REGISTRO.length, 18);
  assert.ok(!TOLVAS_PARA_REGISTRO.some(t => t.id === 21 || t.plano === 19));
  assert.deepEqual(TOLVAS_PARA_REGISTRO.map(t => t.plano), Array.from({ length: 18 }, (_, i) => i + 1));
});

test("esTolvaAsignable", () => {
  for (const id of [1,2,3,4,5,6,7,8,9,10,12,13,14,16,17,18,19,20,21]) assert.equal(esTolvaAsignable(id), true, String(id));
  for (const id of [11, 15, 0, 22, "5", null, undefined]) assert.equal(esTolvaAsignable(id), false, String(id));
});

test("etiquetaTolva", () => {
  assert.equal(etiquetaTolva(10).texto, "T5");
  assert.equal(etiquetaTolva(10).titulo, "Tolva 5 (id interno 10)");
  assert.equal(etiquetaTolva(21).texto, "Tanque 19");
  assert.equal(etiquetaTolva(11).texto, "Retirada");
  assert.equal(etiquetaTolva(15).texto, "Retirada");
  assert.equal(etiquetaTolva(99).texto, "Desconocida");
  assert.equal(etiquetaTolva(null), null);
});

test("sqlDescuento", () => {
  const sql = sqlDescuento(10);
  assert.ok(sql.includes("tolva_10 - $1"));
  assert.equal(COLUMNAS_ESTADO_TOLVAS.length, 21);
  const [insert, select] = sql.split("SELECT");
  for (let i = 1; i <= 21; i++) {
    assert.ok(insert.includes(`tolva_${i}`), `INSERT tolva_${i}`);
    assert.ok(select.includes(`tolva_${i}`), `SELECT tolva_${i}`);
  }
  assert.ok(insert.includes("observaciones") && select.includes("observaciones"));
  assert.ok(!select.includes("tolva_10,"), "la columna descontada va con la resta");
  assert.throws(() => sqlDescuento(22));
  const t21 = sqlDescuento(21);
  assert.ok(t21.includes("tolva_21 - $1") && t21.includes("tolva_1,") && t21.includes("tolva_20,"));
  assert.ok(sql.split("SELECT")[1].includes("tolva_21,"), "sqlDescuento(10) copia tolva_21");
  assert.throws(() => sqlDescuento(11));
  assert.throws(() => sqlDescuento(15));
});

test("TOLVAS_CON_NIVEL: 19, con el tanque, en orden de plano", () => {
  assert.equal(TOLVAS_CON_NIVEL.length, 19);
  assert.ok(TOLVAS_CON_NIVEL.some(t => t.id === 21));
  assert.deepEqual(TOLVAS_CON_NIVEL.map(t => t.plano), Array.from({ length: 19 }, (_, i) => i + 1));
});
