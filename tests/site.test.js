import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import worker, { siteFile } from '../site/src/worker.js';

test('the home page and every design image are served', () => {
  assert.equal(siteFile('/'), 'index.html');
  const designs = JSON.parse(readFileSync(new URL('../data/designs.json', import.meta.url)));
  for (const d of designs) for (const f of [d.file, d.full].filter(Boolean)) assert.equal(siteFile(`/${f}`), f);
  for (const f of ['css/style.css', 'js/app.js', 'js/pricing.js', 'js/mockups.js', 'data/config.json']) {
    assert.equal(siteFile(`/${f}`), f);
    assert.ok(existsSync(new URL(`../${f}`, import.meta.url)));
  }
});

test('nothing outside the site is served', () => {
  for (const p of ['/bot/src/worker.js', '/inbox/a.png', '/README.md', '/.git/config', '/memes/../bot/README.md',
    '/memes/..%2f..%2fREADME.md', '/images/moonshots-originals/being-founder.png']) assert.equal(siteFile(p), null, p);
});

test('content type is set, and source errors are not passed on as pages', async () => {
  const real = globalThis.fetch;
  const env = { SOURCE: 'https://src.example/main' };
  try {
    globalThis.fetch = async (u) => new Response(String(u), { headers: { 'Content-Type': 'text/plain' } });
    const ok = await worker.fetch(new Request('https://shop.example/js/app.js'), env);
    assert.match(ok.headers.get('Content-Type'), /javascript/);
    assert.equal(await ok.text(), 'https://src.example/main/js/app.js');
    globalThis.fetch = async () => new Response('rate limited', { status: 429 });
    assert.equal((await worker.fetch(new Request('https://shop.example/'), env)).status, 502);
  } finally { globalThis.fetch = real; }
});
