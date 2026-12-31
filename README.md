# 2027 日本東北 iPhone App

`docs/` 是成品，放到任何 HTTPS 網站就能從 iPhone 的 Safari 裝到主畫面，離線也能看。

- 改版：用新的行程頁換掉 `src/index.html`，跑 `python3 build.py`（要先 `pip install fonttools brotli`），再把 `docs/` 重新上傳。手機連網打開時會自動更新。
- 檢查：`node test.js`（需要 Playwright）。
- 圖示：`node icons.js`。
- 字型是 Noto Sans TC（SIL OFL 1.1，見 `docs/font-license.txt`）。
