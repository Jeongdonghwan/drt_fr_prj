"""페이지별 og:image(1200×630) — seo-foundation make_og.py 레이아웃 그대로, 배경 사진만 페이지 주제에 맞춘다.
  견종 페이지 = 그 견종 분양 사진, 고양이 일반 = 고양이 사진, 강아지 일반 = 강아지 사진, 창업 = 부산본점 매장 사진(네이버 플레이스)

  python -I scripts/make_og.py [--force]
  WEBBLOG=1 python -I scripts/make_og.py   블로그 서브도메인용 og 만 (content/webblog)
글자는 네이버 정사각형 크롭을 고려해 가운데 630×630 안에 둔다.
"""
import hashlib, json, os, re, sys
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, 'public', 'images')
OUT = os.path.join(ROOT, 'public', 'og')
W, H = 1200, 630
FB, FR = r'C:\Windows\Fonts\malgunbd.ttf', r'C:\Windows\Fonts\malgun.ttf'
ACCENT, BRAND, PHONE = '#b08d6a', '도로시펫', '010-2236-8276'


def fit(d, text, maxw, size):
    while size > 28:
        f = ImageFont.truetype(FB, size)
        if d.textlength(text, font=f) <= maxw: return f
        size -= 4
    return ImageFont.truetype(FB, size)


def card(title, sub, photo, path):
    im = Image.open(photo).convert('RGB')
    s = max(W / im.width, H / im.height); im = im.resize((int(im.width * s) + 1, int(im.height * s) + 1))
    im = im.crop(((im.width - W) // 2, (im.height - H) // 2, (im.width - W) // 2 + W, (im.height - H) // 2 + H))
    im = ImageEnhance.Brightness(im).enhance(0.42)
    d = ImageDraw.Draw(im)
    d.rectangle([285, 150, 297, 480], fill=ACCENT)
    f = fit(d, title, 590, 84)
    y = 315 - f.size * 0.62
    d.text((315, y), title, font=f, fill='white')
    d.text((315, y + f.size * 1.18 + 8), sub, font=ImageFont.truetype(FR, 30), fill='#e6e9ee')
    d.text((315, 520), f'{BRAND}  ·  {PHONE}', font=ImageFont.truetype(FB, 30), fill=ACCENT)
    im.save(path, quality=80, optimize=True, progressive=True)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    force = '--force' in sys.argv
    os.makedirs(OUT, exist_ok=True)
    store_rooms = [os.path.join(IMG, 'place-front.webp')]  # 부산본점 외관(간판이 보이는 사진, 사용자 선택 2026-10-29)
    if os.environ.get('WEBBLOG'):   # 서브도메인 블로그(deploy_blog.sh): blog-home·blog(목록)·blog-<글 slug> 만, 매번 다시 (본 사이트 글과 slug 가 겹쳐도 블로그 제목으로)
        import glob
        items = [('blog-home', '도로시펫 블로그', '충남·충북 펫샵 창업 · 가맹 상담', store_rooms), ('blog', '도로시펫 블로그 전체 글', '분양샵 가맹 창업', store_rooms)]
        for f in glob.glob(os.path.join(ROOT, 'content', 'webblog', '[!_]*.md')):
            head = open(f, encoding='utf-8').read().split('---')[1]
            meta = dict((l.split(':', 1)[0].strip(), l.split(':', 1)[1].strip().strip('"')) for l in head.strip().splitlines() if ':' in l)
            kw, rg = meta.get('keyword') or meta['title'], meta.get('region', '').strip()
            items.append((f"blog-{meta['slug']}", kw if not rg or rg in kw else f'{rg} {kw}', '도로시펫 가맹 창업 상담', store_rooms))
        for slug, title, sub, photos in items: card(title, sub, photos[0], os.path.join(OUT, f'{slug}.jpg'))
        print(f'og {len(items)}장 생성 (WEBBLOG)'); return
    pages = json.load(open(os.path.join(ROOT, 'data', 'pages.json'), encoding='utf-8'))
    items = [('home', '도로시펫 가맹 창업', '상담부터 오픈까지 11단계', [os.path.join(IMG, 'place-front.webp')])]
    import glob, re as _re
    for f in glob.glob(os.path.join(ROOT, 'content', 'blog', '[!_]*.md')):  # 창업 가이드 글 (공개일 상관없이 미리 만든다)
        head = open(f, encoding='utf-8').read().split('---')[1]
        meta = dict((l.split(':', 1)[0].strip(), l.split(':', 1)[1].strip().strip('"')) for l in head.strip().splitlines() if ':' in l)
        items.append((f"blog-{meta['slug']}", meta.get('keyword') or meta['title'], '도로시펫 창업 가이드', store_rooms))
    for p in pages['franchise']:
        items.append((p['slug'], p['kw'], '도로시펫 가맹 창업 상담', store_rooms))
    # 확장 페이지(2026-11-24): 주제·업종어마다 한 장을 함께 쓴다 (4,000장을 따로 만들지 않는다)
    for f in glob.glob(os.path.join(ROOT, 'data', 'topics', '*.json')):
        t = json.load(open(f, encoding='utf-8')); items.append((f"x-t-{t['id']}", f"창업 {t['name']}", '도로시펫 가맹 창업 안내', store_rooms))
    for w in sorted({x['word'] for x in json.load(open(os.path.join(ROOT, 'data', 'fr-extra.json'), encoding='utf-8'))}):
        items.append((f'x-w-{w}', w, '도로시펫 가맹 창업 상담', store_rooms))
    n = 0
    for slug, title, sub, photos in items:
        path = os.path.join(OUT, f'{slug}.jpg')
        if os.path.exists(path) and not force: continue
        h = int(hashlib.md5(slug.encode()).hexdigest(), 16)
        card(title, sub, photos[h % len(photos)], path); n += 1
    print(f'og {n}장 생성')


if __name__ == '__main__':
    main()
