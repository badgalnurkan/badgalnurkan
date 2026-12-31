'use strict';
// AI panel layout/interaction checks with a stub model worker (no download).
// Run: node tests/local-ai.browser.cjs   (needs playwright, see README)
const { chromium, webkit, firefox } = require('playwright');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = process.env.SITE_ROOT || path.join(__dirname, '..');
const shots = process.env.SHOTS || '';
const sizes = [[320,568],[375,812],[430,932],[844,390],[768,1024],[1440,900],[1920,1080],[3840,2160]];
const types = { '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.html':'text/html' };
const stub = `self.onmessage=e=>{const m=e.data;
 if(m.type==='load')postMessage({type:'ready',modelId:m.model.id});
 if(m.type==='generate'){const long=Array.from({length:80},(_,i)=>'Satır '+i+'.').join('\\n');
  postMessage({type:'token',requestId:m.requestId,text:'<think>gizli'});
  postMessage({type:'token',requestId:m.requestId,text:'</think>'});
  let n=0;const id=setInterval(()=>{if(n<80){postMessage({type:'token',requestId:m.requestId,text:'Satır '+n+'.\\n'});n++}
   else{clearInterval(id);postMessage({type:'done',requestId:m.requestId,text:'<think>gizli</think>'+long})}},15)}}`;
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/ai-assistant/worker.mjs') { res.setHeader('content-type','text/javascript'); return res.end(stub); }
  fs.readFile(path.join(root, p === '/' ? 'index.html' : p), (err, data) => {
    if (err) { res.statusCode = 404; return res.end(); }
    res.setHeader('content-type', types[path.extname(p)] || 'text/html'); res.end(data);
  });
});
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';
  let failed = 0, ran = 0;
  for (const [name, engine] of Object.entries({ chromium, webkit, firefox })) {
    if (process.env.ENGINE && process.env.ENGINE !== name) continue;
    const browser = await engine.launch(name === 'chromium' ? { channel: 'chromium' } : {});
    for (const [width, height] of sizes) {
      const touch = width <= 1024 && name !== 'firefox';
      const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, locale: 'tr-TR' });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const errors = [], bad = []; page.on('pageerror', e => errors.push(e.message));
      const check = (ok, label) => { if (!ok) bad.push(label); };
      const box = () => page.evaluate(() => { const r = s => document.querySelector(s).getBoundingClientRect(), b = document.querySelector('.lai-body'), c = r('.lai-composer'), m = r('.lai-modal');
        return { view: b.clientHeight, gap: b.scrollHeight - b.scrollTop - b.clientHeight, top: b.scrollTop, max: b.scrollHeight - b.clientHeight, inside: c.bottom <= innerHeight + 1 && m.top >= -1 && m.right <= innerWidth + 1, wide: document.querySelector('.lai-modal').scrollWidth <= m.width + 1 }; });
      try {
        await page.route(u => !u.href.startsWith(url), r => r.abort());
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.locator('.lai-edge').click();
        await page.locator('.lai-modal').waitFor();
        await page.waitForTimeout(150);
        let b = await box();
        check(b.inside && b.wide, 'first-run fits'); check(b.view >= 100, 'first-run body ' + b.view);
        if (shots) await page.screenshot({ path: path.join(shots, `${name}-${width}x${height}-ilk.png`) });
        await page.locator('[data-lai-action="accept-download"]').click();
        await page.locator('[data-lai-input]').fill('Merhaba');
        await page.locator('[data-lai-action="send"]').click();
        // Wait for real overflow, and confirm the view is following the reply.
        await page.waitForFunction(() => document.querySelector('.lai-body').scrollTop > 20 && /Satır \d/.test(document.querySelector('.lai-messages').textContent));
        check(await page.locator('[data-lai-action="send"]').isHidden(), 'still streaming when reader scrolls');
        // Reader scrolls up while tokens arrive: must not be pulled back down.
        await page.evaluate(() => { document.querySelector('.lai-body').scrollTop = 0; });
        await page.waitForFunction(() => !document.querySelector('[data-lai-action="send"]').hidden);
        b = await box(); check(b.top < 5, 'stays where reader scrolled'); check(b.max > 50, 'scrollable');
        check(b.view >= 100, 'chat body ' + b.view); check(b.inside && b.wide, 'chat fits');
        check(!(await page.locator('.lai-messages').textContent()).includes('gizli'), 'reasoning hidden');
        await page.locator('.lai-body').hover();
        if (!(name === 'webkit' && touch)) { await page.mouse.wheel(0, 200); await page.waitForTimeout(400); check((await box()).top > 20, 'wheel scroll'); }
        if (shots) await page.screenshot({ path: path.join(shots, `${name}-${width}x${height}-sohbet.png`) });
        await page.locator('.lai-down').click();
        await page.waitForFunction(() => { const b = document.querySelector('.lai-body'); return b.scrollHeight - b.scrollTop - b.clientHeight < 5; });
        await page.locator('.lai-down').waitFor({ state: 'hidden' });
        const side = await page.evaluate(() => innerWidth - document.querySelector('.lai-modal').getBoundingClientRect().right);
        if (side > 12) { await page.mouse.click(width - 5, height / 2); check(await page.locator('.lai-overlay').isHidden(), 'right side closes'); }
        // Reload: consent is remembered, model is not in memory; it must be loadable.
        await page.reload({ waitUntil: 'domcontentloaded' });
        await page.locator('.lai-edge').click();
        await page.locator('[data-lai-action="send"]').click();
        await page.waitForFunction(() => /Gönder|Send/.test(document.querySelector('[data-lai-action="send"]').textContent));
      } catch (e) { bad.push(String(e.message).split('\n').slice(0, 4).join(' ')); }
      if (errors.length) bad.push('pageerror ' + errors.join('|'));
      ran++; if (bad.length) failed++;
      console.log(bad.length ? 'FAIL' : 'PASS', name, width + 'x' + height, bad.join(' ; '));
      await ctx.close();
    }
    await browser.close();
  }
  server.close(); console.log(`${ran - failed}/${ran} passed`); process.exitCode = failed ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
