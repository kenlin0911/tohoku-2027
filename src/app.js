// ── App 版：安裝說明、離線、更新、從背景回來時重算日期 ──
const alone = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
const recall = k => { try { return localStorage.getItem(k); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
function tip(html, ok) {
  $('.tip')?.remove(); const e = document.createElement('div'); e.className = 'tip'; e.setAttribute('role', 'status'); e.innerHTML = html; document.body.append(e);
  e.addEventListener('click', x => { const b = x.target.closest('button'); if (!b) return; e.remove(); if (b.className === 'main') ok?.(); });
}
{
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), inapp = /Line\/|FBAN|FBAV|Instagram|MicroMessenger/.test(ua);
  if (ios && !alone && !recall('tohoku-tip')) tip(inapp
    ? '<h2>請改用 Safari 打開</h2><p>這個 App 裡的瀏覽器不能安裝。按右下角或右上角的選單，選「用 Safari 打開」。</p><div><button type="button" class="main">知道了</button></div>'
    : '<h2>裝到主畫面</h2><ol><li>按 Safari 的分享按鈕（方框加向上箭頭）。沒看到就先按「⋯」</li><li>往下滑，選「加入主畫面」</li><li>按「加入」</li></ol><p>裝好後從主畫面打開一次，之後沒有網路也能看。</p><div><button type="button" class="main">知道了</button></div>', () => keep('tohoku-tip', '1'));
  if (alone) navigator.storage?.persist?.().catch(() => {});
}
// 離線狀態顯示在「準備」最上面
let saved = false;
async function offline() {
  try { const c = await caches.match('./'); saved = !!c && !!navigator.serviceWorker?.controller; } catch { saved = false; }
  const e = $('#offline'); if (e) e.textContent = saved ? '行程、地圖和字型都存在手機裡，沒有網路也能看。Google 地圖和訂票連結要連網；動畫可以在「地圖」頁另外存到手機。' : '還沒存好。連上網路後再打開一次，就會自動存到手機。';
}
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then(r => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    offline(); if (had) tip('<h2>行程有新版本</h2><p>重新載入就會換成新的，打勾的紀錄會留著。</p><div><button type="button">晚一點</button><button type="button" class="main">重新載入</button></div>', () => location.reload());
  });
}
addEventListener('hashchange', offline);
// 動畫比較大，要不要存到手機由使用者決定
async function filmBox(say) {
  const e = $('.keep'); if (!e || !('caches' in window)) return;
  const u = new URL(e.dataset.film, location.href).href, c = await caches.open('film'), has = !!await c.match(u);
  for (const k of await c.keys()) if (k.url !== u) await c.delete(k);   // 換版後，舊動畫不留在手機裡佔空間
  e.innerHTML = `<p class="sub" role="status">${say || (has ? '動畫已經存在手機裡，沒有網路也能播。' : '現在要連網才能播。先存到手機，離線也能看。')}</p><div class="lk"><button type="button"${has ? '' : ' class="main"'}>${has ? '從手機刪除動畫' : `存到手機（${e.dataset.mb} MB）`}</button></div>`;
  $('button', e).onclick = async () => {
    if (has) { await c.delete(u); return filmBox(); }
    const s = $('p', e); $('button', e).disabled = true; s.textContent = '下載中…';
    try {
      const r = await fetch(u, { cache: 'no-store' }); if (r.status !== 200) throw 0;
      const all = +r.headers.get('content-length') || e.dataset.mb * 1e6, rd = r.body.getReader(), got = []; let n = 0, x;
      while (!(x = await rd.read()).done) { got.push(x.value); n += x.value.length; s.textContent = `下載中 ${Math.min(99, Math.round(n / all * 100))}%，先不要關掉 App`; }
      await c.put(u, new Response(new Blob(got, { type: 'video/mp4' }), { headers: { 'Content-Type': 'video/mp4', 'Content-Length': n } })); filmBox();
    } catch { filmBox('沒有存成功。確認有網路、手機還有空間，再按一次。'); }
  };
}
addEventListener('hashchange', () => filmBox());
// App 常常在背景放好幾天：回來時重算倒數和「現在」，跨日就換到今天
const count = () => { const n = gap(D.days[0].d, zone(8)), t = today(); $('#count').textContent = t >= 0 ? `今天是第 ${t + 1} 天` : n > 0 ? `離出發 ${n} 天` : ''; };
const nowMark = () => { $$('.it.now').forEach(e => e.classList.remove('now')); const t = zone(9), h = t.slice(11, 16); if (D.days[cur]?.d === t.slice(0, 10)) $$('.it').find(e => e.dataset.t <= h && h < e.dataset.e)?.classList.add('now'); };
let last = today();
const fresh = () => {
  if (document.hidden) return; count(); const t = today();
  if (t !== last) { last = t; if (t >= 0 && document.body.dataset.v === 'day') { location.hash = 'd' + D.days[t].k; return; } }
  nowMark();
};
document.addEventListener('visibilitychange', fresh); addEventListener('pageshow', fresh); setInterval(fresh, 60000);
