import assert from "node:assert/strict";
import test from "node:test";
import { boundaryActive, cdrDomainGuides, sectionGuides } from "../app/guide-data.ts";

test("every CDR domain has boundaries that cover its score steps", () => {
  for (const key of ["memory", "orientation", "judgment", "community", "home", "care"]) {
    const g = cdrDomainGuides[key];
    assert.ok(g && g.boundaries.length >= 3 && g.pitfalls.length >= 1, key);
    assert.equal(g.boundaries.at(-1).between[1], 3, key);
  }
  assert.deepEqual(cdrDomainGuides.care.boundaries[0].between, [0, 1]);
});

test("boundary highlight follows the selected score", () => {
  const b = { between: [0.5, 1], text: "" };
  assert.equal(boundaryActive(b, 1), true);
  assert.equal(boundaryActive(b, 0.5), true);
  assert.equal(boundaryActive(b, 2), false);
  assert.equal(boundaryActive(b, null), false);
  assert.ok(sectionGuides.gds.boundaries.every((x) => x.between[1] - x.between[0] === 1));
});
