// 창업 가이드 글 로더 — content/blog/*.md (프런트매터 + '## 소제목' 문단·불릿).
// 공개일(date)이 오늘(KST, env BUILD_DATE 우선)보다 뒤인 글은 목록·글·사이트맵·RSS·og 에서 뺀다 → 미리 써 두고 날짜대로 열린다.
// '_' 로 시작하는 파일(_example.md 등)은 읽지 않는다.
import fs from 'node:fs';
import path from 'node:path';

// blocks: 문단·불릿·표·사진을 쓴 순서대로 (WEBBLOG 글 화면이 쓴다. 본 사이트 글 화면은 p·list 그대로)
//   표 = '| a | b |' 줄들(둘째 줄 '|---|' 구분선), 사진 = 한 줄에 '![alt](/images/…webp)', 링크 = 문장 안 '[글자](/경로/)'
export type Block = { k: 'p'; t: string } | { k: 'ul'; items: string[] } | { k: 'table'; rows: string[][] } | { k: 'img'; src: string; alt: string };
export type Post = { slug: string; title: string; description: string; keyword: string; date: string; sections: { h: string; p: string[]; list: string[]; blocks: Block[] }[] };

const DIR = path.join(process.cwd(), 'content', process.env.WEBBLOG ? 'webblog' : 'blog'); // WEBBLOG=1: 서브도메인 블로그(scripts/deploy_blog.sh)
const today = () => process.env.BUILD_DATE || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

function parse(raw: string): Post | null {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) return null;
  const meta: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const k = line.indexOf(':');
    if (k > 0) meta[line.slice(0, k).trim()] = line.slice(k + 1).trim().replace(/^"(.*)"$/, '$1');
  }
  const sections: Post['sections'] = [];
  let cur: Post['sections'][number] | null = null;
  for (const line of m[2].split(/\r?\n/)) {
    const h = line.match(/^##\s+(.*)$/);
    if (h) { if (cur) sections.push(cur); cur = { h: h[1].trim(), p: [], list: [], blocks: [] }; continue; }
    if (!cur) continue;
    const b = cur.blocks, last = b[b.length - 1], t = line.trim();
    const li = line.match(/^[-*]\s+(.*)$/), img = t.match(/^!\[([^\]]*)\]\((\/[^)\s]+)\)$/);
    if (li) { cur.list.push(li[1].trim()); if (last?.k === 'ul') last.items.push(li[1].trim()); else b.push({ k: 'ul', items: [li[1].trim()] }); }
    else if (img) b.push({ k: 'img', alt: img[1], src: img[2] });
    else if (t.startsWith('|')) {
      if (/^\|[\s:|-]+\|$/.test(t)) continue; // 머리줄 구분선
      const row = t.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      if (last?.k === 'table') last.rows.push(row); else b.push({ k: 'table', rows: [row] });
    } else if (t) { cur.p.push(t); b.push({ k: 'p', t }); }
  }
  if (cur) sections.push(cur);
  if (!meta.slug || !meta.title || !meta.date) return null;
  return { slug: meta.slug, title: meta.title, description: meta.description || '', keyword: meta.keyword || '', date: meta.date, sections };
}

let cache: Post[] | null = null;
export function getPosts(): Post[] {
  if (cache) return cache;
  let files: string[] = [];
  try { files = fs.readdirSync(DIR).filter((f) => f.endsWith('.md') && !f.startsWith('_')); } catch {}
  const t = today();
  cache = files.map((f) => parse(fs.readFileSync(path.join(DIR, f), 'utf-8'))).filter((p): p is Post => !!p && p.date <= t)
    .sort((a, b) => b.date.localeCompare(a.date));
  return cache;
}
export const getPost = (slug: string) => getPosts().find((p) => p.slug === decodeURIComponent(slug));
export const postPath = (p: Post) => `/blog/${p.slug}/`;
export const postEncPath = (p: Post) => `/blog/${encodeURIComponent(p.slug)}/`;
