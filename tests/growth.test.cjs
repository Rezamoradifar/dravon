const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const vm = require("node:vm");
const ts = require("typescript");

const source = fs.readFileSync(path.join(__dirname, "../lib/growth.ts"), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
});
const helpers = {};
vm.runInNewContext(outputText, { exports: helpers });
const { metric, rise, validWindow, compareRounds, trend24h } = helpers;
const windowA = "0x" + "a".repeat(40);
const windowB = "0x" + "b".repeat(40);
const round = { roundWindow: windowA, userCount: 52n, roundPoints: 8n, pointValue: "$0.125", roundEnteredUSD: "$30", allEnteredUSD: "$1,230" };

test("V8 dollar amounts are parsed without treating missing data as zero", () => {
  assert.equal(metric("$1,230.055"), 1230.055);
  assert.equal(metric("$0.000"), 0);
  assert.equal(metric(7n), 7);
  for (const bad of [null, undefined, "", "-", "$12,34", "5 / 8", "Round: $10", "0x5", -5, NaN, Infinity, 2n ** 90n]) {
    assert.equal(metric(bad), undefined);
  }
});

test("show increases only at visible precision and with two actual readings", () => {
  assert.equal(rise("$0.231", "$0.23", true).amount, 0.001);
  assert.equal(rise("$0.231", "$0.23", true).usd, true);
  assert.equal(rise(1n, 0n).amount, 1);
  for (const pair of [[0, 0], [1, 2], [1, 1], [1, null], [NaN, 0], [0.0001, 0]]) {
    assert.equal(rise(...pair), undefined);
  }
});

test("do not compare an unavailable, zero or repeated window", () => {
  assert.equal(validWindow(windowA), true);
  for (const previous of [undefined, round, { ...round, roundWindow: windowA.toUpperCase() },
    { ...round, roundWindow: "0x" + "0".repeat(40) }, { ...round, roundWindow: "0xab" }]) {
    assert.equal(Object.keys(compareRounds(round, previous)).length, 0);
  }
});

test("comparisons are independent for each round metric", () => {
  const change = compareRounds(round, { ...round, roundWindow: windowB, userCount: 49n, roundPoints: 8n,
    pointValue: "$0.12", roundEnteredUSD: "$60", allEnteredUSD: "$1,200" });
  assert.equal(change.users.amount, 3);
  assert.equal(change.unit.amount, 0.005);
  assert.equal(change.total.amount, 30);
  assert.equal(change.volume, undefined);
  assert.equal(change.points, undefined);
});

test("market arrows follow the displayed 24h change", () => {
  assert.equal(trend24h(1.11), "up");
  assert.equal(trend24h(-1.11), "down");
  for (const n of [0, -0.003, 0.003]) assert.equal(trend24h(n), "flat");
  for (const n of [NaN, Infinity, undefined]) assert.equal(trend24h(n), undefined);
});
