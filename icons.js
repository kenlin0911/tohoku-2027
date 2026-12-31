// 用行程頁的刺繡狐狸畫 App 圖示：node icons.js
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const out = path.join(__dirname, 'docs/icons'); fs.mkdirSync(out, { recursive: true });
  const s = fs.readFileSync(path.join(__dirname, 'src/index.html'), 'utf8').split('<script>{')[1], lib = s.slice(0, s.indexOf('const $ ='));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
  await p.setContent(`<style>body{margin:0;width:100vw;height:100vh;display:grid;place-items:center;--t-w:#fff;--t-r:#ff6a52;--t-b:#8fc6e8;--t-g:#83c791;--t-y:#ffd166;background:#23457f}svg{width:var(--z);height:var(--z)}</style><div id="x"></div>`);
  await p.addScriptTag({ content: `{${lib};document.querySelector('#x').innerHTML=Stitch.icon(I,'fox')}` });
  await p.addStyleTag({ content: '#x{display:grid}' });
  for (const [n, size, z] of [['icon-180.png', 180, 78], ['icon-192.png', 192, 78], ['icon-512.png', 512, 78], ['maskable-512.png', 512, 62]]) {
    await p.setViewportSize({ width: size, height: size }); await p.evaluate(z => document.body.style.setProperty('--z', z + 'vw'), z);
    await p.screenshot({ path: path.join(out, n) });
  }
  await b.close();
})();
