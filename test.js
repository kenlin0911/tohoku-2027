// 檢查 App：node test.js（畫面存到 shots/）
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const T = { html: 'text/html; charset=utf-8', js: 'text/javascript', webmanifest: 'application/manifest+json', woff2: 'font/woff2', png: 'image/png', jpg: 'image/jpeg' };
const D = path.join(__dirname, 'docs'); let swExtra = '', bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'OK  ' : 'FAIL', n, x); };
const srv = http.createServer((q, r) => { let p = q.url.split('?')[0]; if (!p.startsWith('/trip/')) { r.writeHead(404); return r.end(); } p = p.slice(6) || 'index.html'; const f = path.join(D, p); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[p.split('.').pop()] || 'text/plain' }); r.end(p === 'sw.js' ? fs.readFileSync(f, 'utf8').replace(/VERSION = '/, m => m + swExtra) : fs.readFileSync(f)); });
(async () => {
  await new Promise(r => srv.listen(8123, r)); const U = 'http://localhost:8123/trip/', S = path.join(__dirname, 'shots'); fs.mkdirSync(S, { recursive: true });
  const b = await chromium.launch(), ctx = await b.newContext({ ...devices['iPhone 14'], locale: 'zh-TW' }), p = await ctx.newPage(), errs = [], out = new Set();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => { if (!r.url().startsWith('http://localhost') && !r.url().startsWith('data:')) out.add(r.url()); });
  await p.goto(U); await p.waitForTimeout(2500); ok('Safari 顯示安裝說明', await p.locator('.tip h2').innerText() === '裝到主畫面'); await p.screenshot({ path: S + '/1-install.png' });
  await p.click('.tip .main'); await p.reload(); await p.waitForTimeout(500); ok('按過就不再出現', !await p.locator('.tip').count());
  ok('Service worker 接手', await p.evaluate(() => !!navigator.serviceWorker.controller));
  const cdp = await ctx.newCDPSession(p); const m = await cdp.send('Page.getAppManifest'); ok('Manifest 沒有錯誤', !m.errors.length, JSON.stringify(m.errors)); const ie = await cdp.send('Page.getInstallabilityErrors').catch(() => ({})); console.log('     可安裝檢查', JSON.stringify(ie.installabilityErrors));
  await ctx.setOffline(true); srv.close(); srv.closeAllConnections();
  await p.goto(U); await p.waitForTimeout(1500); ok('離線可以開啟', await p.locator('.it').count() > 3); ok('離線字型', await p.evaluate(() => [...document.fonts].some(f => f.status === 'loaded'))); await p.screenshot({ path: S + '/2-day.png' });
  const days = await p.$$eval('.strip a', a => a.map(x => x.getAttribute('href'))); let n = 0, over = [];
  for (const h of days) { await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(60); if (await p.locator('.day .it').count() > 2) n++; if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) over.push(h); } ok('離線 22 天都看得到', n === 22, n); 
  for (const [h, f] of [['map-all', 3], ['book', 4], ['stay', 5], ['prep', 6]]) { await p.evaluate(h => location.hash = h, h); await p.waitForTimeout(900); if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)) over.push(h); await p.screenshot({ path: `${S}/${f}-${h}.png` }); }
  ok('沒有橫向溢出', !over.length, over); ok('準備頁說已離線', /沒有網路也能看/.test(await p.locator('#offline').innerText()));
  await p.locator('.chk input').first().check(); await p.reload(); await p.waitForTimeout(500); ok('離線打勾會保留', await p.locator('.chk input').first().isChecked());
  await new Promise(r => srv.listen(8123, r)); await ctx.setOffline(false); swExtra = 'x'; await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())); await p.waitForTimeout(1500); ok('改版會提示', /新版本/.test(await p.locator('.tip h2').innerText().catch(() => '')));
  await p.click('.tip .main'); await p.waitForTimeout(800); ok('更新後打勾還在', await p.locator('.chk input').first().isChecked()); ok('只留一份快取', await p.evaluate(async () => (await caches.keys()).length) === 1);
  // 旅途中：放在背景跨日，回來自動換到今天
  const c2 = await b.newContext({ ...devices['iPhone 14'] }), q = await c2.newPage(); await q.clock.install({ time: new Date('2027-01-30T11:30:00+09:00') }); await q.goto(U); await q.clock.runFor(2000); ok('旅途中打開是今天', await q.evaluate(() => $count()).catch(async () => await q.locator('#count').innerText()) === '今天是第 6 天', await q.locator('.now h3').innerText());
  await q.clock.setFixedTime(new Date('2027-01-31T10:10:00+09:00')); await q.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await q.waitForTimeout(300); ok('隔天回來換到 1/31', await q.evaluate(() => location.hash) === '#d0131', await q.locator('.now h3').innerText().catch(() => '沒有「現在」'));
  const c3 = await b.newContext({ ...devices['iPhone 14'], userAgent: devices['iPhone 14'].userAgent + ' Line/14.0' }), l = await c3.newPage(); await l.goto(U); ok('LINE 裡提示改用 Safari', /Safari/.test(await l.locator('.tip h2').innerText()));
  ok('沒有連到外部', !out.size, [...out]); ok('沒有程式錯誤', !errs.length, errs.join(' | ')); await b.close(); srv.close(); process.exit(bad ? 1 : 0);
})();
