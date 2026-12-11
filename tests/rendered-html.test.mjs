import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}


test("renders the assessment and all five medication entry points", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<html[^>]+lang="ko"/);
  assert.match(html, /JNUH PSY/);
  assert.match(html, /약제 급여기준 참고/);
  assert.equal((html.match(/class="medication-trigger"/g) ?? []).length, 5);
  assert.equal((html.match(/aria-haspopup="dialog"/g) ?? []).length, 5);
  assert.doesNotMatch(html, /defaultOpen|codex-preview|Building your site/);
  assert.match(html, /CDR 입력 방식/);
  assert.match(html, /면담 가이드 열기/);
  assert.match(html, /나머지 모두 없음/);
  assert.match(html, /모두 정상 \(0점\)/);
  assert.match(html, /CERAD를 시행하지 않음/);
  assert.match(html, /급여 확인 사항/);
  assert.match(html, /id="diagnosis"/);
  assert.match(html, /진단 · DSM-5-TR 신경인지장애/);
  assert.match(html, /href="#diagnosis"/);
  assert.match(html, /class="guide-card"/);
  assert.match(html, /자주 하는 실수/);

  assert.match(html, /jnuh-psy-theme/);
  assert.match(html, /class="theme-toggle"/);
  assert.match(html, /role="switch"[^>]*aria-checked="true"[^>]*help-switch/);
  // Brief mode is the default: interview answer fields render only in guide mode.
  assert.doesNotMatch(html, /memory-caregiver-living-answer|memory-remote-patient-answer/);
  assert.equal((html.match(/class="nav-domain-score unscored"/g) ?? []).length, 6);
  assert.doesNotMatch(html, /보호자 면담 체크리스트|기억력 면담 질문 예시/);
  assert.match(html, /jnuhpsy\.com\/cdr/);
});
