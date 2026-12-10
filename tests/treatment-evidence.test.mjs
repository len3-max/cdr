// Run with: node --experimental-strip-types --test tests/treatment-evidence.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { antiAmyloidHint, bpsdDrugHint, diseaseEvidence, evidenceResultLines } from "../app/treatment-evidence.ts";
import { medicationDxOptions } from "../app/medication-scoring.ts";

test("every diagnosis option has an evidence card with sources", () => {
  for (const o of medicationDxOptions) {
    const d = diseaseEvidence[o.value];
    assert.ok(d, o.label);
    assert.ok(d.drugs.length > 0 && d.sources.length > 0, o.label);
  }
});

test("Korean approval marks: rivastigmine only for PDD, none for DLB", () => {
  const approved = (dx) => diseaseEvidence[dx].drugs.filter((x) => x.approval === "있음").map((x) => x.name);
  assert.deepEqual(approved("PDD"), ["리바스티그민"]);
  assert.deepEqual(approved("DLB"), []);
});

test("anti-amyloid hint follows stage only", () => {
  assert.equal(antiAmyloidHint("", null, null), null);
  assert.equal(antiAmyloidHint("", 0.5, 26).level, "info");
  assert.match(antiAmyloidHint("", 1, 20).text, /22–30/);
  assert.equal(antiAmyloidHint("", 2, 18).level, "warn");
  assert.match(antiAmyloidHint("", 0, 29).text, /허가 대상이 아닙니다/);
  assert.match(antiAmyloidHint("DLB", 1, 24).text, /알츠하이머병에만/);
});

test("BPSD hints: agitation points at antipsychotics and flags valproate; apathy has a note only", () => {
  const ids = bpsdDrugHint("npi-agitation").classes.map((c) => c.id);
  assert.ok(ids.includes("antipsychotic") && ids.includes("valproate"));
  const apathy = bpsdDrugHint("npi-apathy");
  assert.equal(apathy.classes.length, 0);
  assert.match(apathy.note, /무감동/);
});

test("result lines carry approval, coverage and review status", () => {
  const lines = evidenceResultLines("DLB");
  assert.match(lines[0], /국내 허가 없음 · 급여 없음/);
  assert.match(lines.at(-1), /검토 전/);
});
