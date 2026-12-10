// Run with: node --experimental-strip-types --test tests/medication-scoring.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { medicationRows } from "../app/medication-scoring.ts";

const statuses = (input) => medicationRows({ gds: null, globalCdr: null, dx: "", ...input }).map((r) => r.status);

test("Alzheimer's: moderate dementia matches all rows", () => {
  assert.deepEqual(statuses({ mmse: 18, globalCdr: 2 }), ["match", "match", "match", "match", "match"]);
});

test("Alzheimer's: severe (MMSE < 10, CDR 3) excludes galantamine/capsule", () => {
  assert.deepEqual(statuses({ mmse: 8, globalCdr: 3 }), ["match", "match", "unmet", "match", "match"]);
});

test("Alzheimer's: mild (MMSE 24, GDS 3) only cholinesterase inhibitors", () => {
  assert.deepEqual(statuses({ mmse: 24, gds: 3 }), ["match", "match", "match", "unmet", "unmet"]);
});

test("Alzheimer's: MMSE 27 meets nothing", () => {
  assert.deepEqual(statuses({ mmse: 27, globalCdr: 1 }), ["unmet", "unmet", "unmet", "unmet", "unmet"]);
});

test("PDD: only rivastigmine rows are scored, with MMSE 10–26 + CDR 1–2 / GDS 3–5", () => {
  assert.deepEqual(statuses({ mmse: 20, globalCdr: 2, dx: "PDD" }), ["na", "match", "match", "na", "na"]);
  assert.deepEqual(statuses({ mmse: 20, gds: 5, dx: "PDD" }), ["na", "match", "match", "na", "na"]);
});

test("PDD: severe stage is not covered for rivastigmine patch", () => {
  assert.deepEqual(statuses({ mmse: 15, globalCdr: 3, dx: "PDD" }), ["na", "unmet", "unmet", "na", "na"]);
  assert.deepEqual(statuses({ mmse: 8, globalCdr: 2, dx: "PDD" }), ["na", "unmet", "unmet", "na", "na"]);
  assert.deepEqual(statuses({ mmse: 20, gds: 6, dx: "PDD" }), ["na", "unmet", "unmet", "na", "na"]);
});

test("missing MMSE never matches", () => {
  assert.deepEqual(statuses({ mmse: null, globalCdr: 2 }), ["unmet", "unmet", "unmet", "unmet", "unmet"]);
});

test("DLB: no row is scored, whatever the scores", () => {
  assert.deepEqual(statuses({ mmse: 20, globalCdr: 2, dx: "DLB" }), ["na", "na", "na", "na", "na"]);
  assert.deepEqual(statuses({ mmse: 24, gds: 3, dx: "DLB" }), ["na", "na", "na", "na", "na"]);
});

test("VaD and FTD: no row is scored", () => {
  assert.deepEqual(statuses({ mmse: 20, globalCdr: 2, dx: "VaD" }), ["na", "na", "na", "na", "na"]);
  assert.deepEqual(statuses({ mmse: 20, globalCdr: 2, dx: "FTD" }), ["na", "na", "na", "na", "na"]);
});
