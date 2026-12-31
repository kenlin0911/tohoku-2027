"""把行程頁 src/index.html 做成可以裝到 iPhone 主畫面的 App，輸出到 docs/。
改版時：用新的行程頁換掉 src/index.html，再跑 python3 build.py（需要 fonttools、brotli）。"""
import hashlib, json, re, shutil
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

R = Path(__file__).parent; S = R / 'src'; O = R / 'docs'; O.mkdir(exist_ok=True)
FILM = 'https://claude.ai/artifact/9L22n4tuP51k4gFXDNz9pw#map-all'
h = (S / 'index.html').read_text('utf8')

def sub(old, new, n=1):
    global h
    assert h.count(old) == n, (h.count(old), old[:80])
    h = h.replace(old, new)

# 字型改成自己帶，沒有網路也一樣
h, n = re.subn(r'<link rel="(?:preconnect|stylesheet)" href="https://fonts\.[^>]+>\n?', '', h); assert n == 3, n
sub('<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">', '''<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow">
<meta name="theme-color" content="#23457f" media="(prefers-color-scheme:light)">
<meta name="theme-color" content="#1c3866" media="(prefers-color-scheme:dark)">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/icon-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="日本東北">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="preload" href="font.woff2" as="font" type="font/woff2" crossorigin>''')
sub('<style>\n', "<style>\n@font-face{font-family:'Noto Sans TC';src:url(font.woff2) format('woff2');font-weight:100 900;font-display:swap}\n")
sub('</style>', (S / 'app.css').read_text('utf8') + '</style>')
sub('<body class="pub">', '<body>\n<div class="bar"></div>')
h, n = re.subn(r'<p class="sub">([^<]*?)，有配樂，要按一下才會播放。</p><video class="film"[^>]*poster="([^"]+)"[^>]*></video>',
    rf'<p class="sub">\1，有配樂。動畫檔案很大，沒有放進 App，按圖片連網看。</p><a class="poster" href="{FILM}" target="_blank" rel="noopener"><img src="\2" alt="打開全程路線動畫" loading="lazy"></a>', h); assert n == 1
poster = re.search(r'class="poster".*?<img src="([^"]+)"', h).group(1)
sub('<div class="paper"><div class="sec"><h2>預算</h2>', '<div class="paper"><div class="sec"><h2>離線使用</h2><p class="sub" id="offline"></p></div><div class="sec"><h2>預算</h2>')
sub('\ngo();\n}</script>', '\n' + (S / 'app.js').read_text('utf8') + 'go(); offline();\n}</script>')
(O / 'index.html').write_text(h, 'utf8')
shutil.copy(S / poster, O / poster); shutil.copy(S / 'OFL.txt', O / 'font-license.txt')

f = TTFont(S / 'NotoSansTC.ttf'); have = f.getBestCmap()
chars = {c for c in h if ord(c) > 32}; print('字型沒有的字：', ''.join(sorted(c for c in chars if ord(c) not in have)) or '無')
o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'tnum', 'locl', 'ccmp', 'mark', 'mkmk']
s = subset.Subsetter(o); s.populate(unicodes={ord(c) for c in chars} | set(range(32, 127))); s.subset(f); f.flavor = 'woff2'; f.save(O / 'font.woff2')

(O / 'manifest.webmanifest').write_text(json.dumps({'id': './', 'name': '2027 日本東北', 'short_name': '日本東北', 'description': '2027/1/25 到 2/15 日本東北自駕行程', 'lang': 'zh-Hant-TW', 'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'portrait', 'background_color': '#23457f', 'theme_color': '#23457f',
    'icons': [{'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'}, {'src': 'icons/maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'}]}, ensure_ascii=False, indent=1), 'utf8')
(O / 'robots.txt').write_text('User-agent: *\nDisallow: /\n'); (O / '.nojekyll').write_text('')
files = ['index.html', 'manifest.webmanifest', 'font.woff2', poster, 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png']
sw = (S / 'sw.js').read_text('utf8')
v = hashlib.sha256(sw.encode() + b''.join((O / x).read_bytes() for x in files)).hexdigest()[:10]
(O / 'sw.js').write_text(sw.replace('__VERSION__', v).replace('__FILES__', json.dumps(['./' if x == 'index.html' else './' + x for x in files])), 'utf8')
print('版本', v); [print(x.relative_to(O), x.stat().st_size) for x in sorted(O.rglob('*')) if x.is_file()]
