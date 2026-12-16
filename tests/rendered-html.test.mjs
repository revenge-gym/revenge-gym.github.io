import assert from "node:assert/strict";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the Revenge Gym home page", async () => {
  const response = await render("/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html\b[^>]*\blang="it"/i);
  assert.match(html, /<title>Revenge Gym/i);
  assert.match(html, /<meta[^>]+name="description"/i);
  assert.match(html, /<h1[^>]*>[\s\S]*RIVINCITA/i);
  assert.match(html, /id="ora-in-sala"/i);
  assert.match(html, /HOIST RS-1201/i);
  assert.match(html, /\/macchine\/dorso\/hoist-rs-1201-lat-pulldown/i);
  assert.match(html, /\/nuove-macchine\/?#hoist-lat-pulldown/i);
  assert.doesNotMatch(html, /in arrivo/i);
  assert.doesNotMatch(html, /fine dicembre/i);
  assert.match(html, /id="contatti"/i);
  assert.match(html, /by nello 2026/i);
  assert.doesNotMatch(html, /Visite uniche giornaliere/i);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site|codex-preview/i);
});

test("keeps the stats page private", async () => {
  const response = await render("/stats");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /noindex/i);
  assert.match(html, /type="password"/i);
});

test("renders the HOIST RS-1201 dorso sheet", async () => {
  const response = await render("/macchine/dorso/hoist-rs-1201-lat-pulldown");
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /RS-1201 Lat Pulldown/i);
  assert.match(html, /HOIST ROC-IT/i);
  assert.match(html, /157 kg/i);
  assert.match(html, /hoist-rs-1201-lat-pulldown\.webp/i);
  assert.doesNotMatch(html, /in arrivo/i);
  assert.match(html, /Guarda la macchina[\s\S]{0,80}in azione/);
  assert.match(html, /Video · in sala/);
  assert.match(html, /Reel Facebook/);
  assert.match(html, /Video · in sala[\s\S]{0,900}Seduta oscillante ROX[\s\S]{0,600}postazione oscilla verso un assetto neutro/);
  const iframeAt = html.indexOf("plugins/video.php");
  const brandAt = html.indexOf("PERCHÉ QUESTA");
  assert.ok(iframeAt > -1 && brandAt > iframeAt);
  assert.match(html, /plugins\/video\.php\?href=https%3A%2F%2Fwww\.facebook\.com%2Freel%2F1542492231028091%2F/);
  assert.match(html, /show_text=false/);
  assert.match(html, /width=267/);
  assert.match(html, /title="Video HOIST RS-1201 ROC-IT"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /scrolling="no"/);
  assert.match(html, /allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"/);
  assert.match(html, /allowfullscreen/i);
  assert.match(html, /href="https:\/\/www\.facebook\.com\/reel\/1542492231028091\/"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /rel="noopener"/);
  assert.match(html, /Guarda il video su Facebook/);
  assert.match(html, /REVENGE MOTION LAB/);
  assert.match(html, /Laboratorio biomeccanico e guida video HOIST RS-1201/);
  const howToAt = html.indexOf("COME SI USA");
  const labAt = html.indexOf("REVENGE MOTION LAB");
  const qualityAt = html.indexOf("QUALITÀ");
  assert.ok(howToAt > -1 && labAt > howToAt && qualityAt > labAt);

  const other = await render("/macchine/dorso/lat-machine-precor");
  assert.equal(other.status, 200);
  const otherHtml = await other.text();
  assert.match(otherHtml, /Lat Machine/i);
  assert.doesNotMatch(otherHtml, /facebook\.com\/plugins\/video/);
  assert.doesNotMatch(otherHtml, /Guarda la macchina/);
  assert.doesNotMatch(otherHtml, /Video · in sala/);
  assert.doesNotMatch(otherHtml, /Reel Facebook/);
  assert.doesNotMatch(otherHtml, /1542492231028091/);
  assert.doesNotMatch(otherHtml, /REVENGE MOTION LAB/);
  assert.doesNotMatch(otherHtml, /Laboratorio biomeccanico/);

  const index = await render("/macchine/dorso");
  assert.equal(index.status, 200);
  const indexHtml = await index.text();
  assert.match(indexHtml, /href="\/macchine\/dorso\/hoist-rs-1201-lat-pulldown"/i);
  assert.match(indexHtml, /RS-1201 Lat Pulldown/i);
});

test("renders core public routes", async () => {
  for (const path of ["/boxe", "/nuove-macchine", "/macchine/gambe"]) {
    const response = await render(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, /<title>[^<]*Revenge Gym/i, path);
    assert.match(html, /<h1\b/i, path);
    if (path === "/nuove-macchine") {
      assert.match(html, /RS-1201/i, path);
      assert.match(html, /hoist-rs-1201-guida-animata\.mp4/i, path);
      assert.match(html, /REVENGE MOTION LAB/, path);
      assert.match(html, /Laboratorio biomeccanico e guida video HOIST RS-1201/, path);
    }
  }
});
