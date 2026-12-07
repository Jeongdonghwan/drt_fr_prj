import type { Metadata } from 'next';
import Link from 'next/link';
import { getPosts, postPath, postEncPath } from '../../lib/blog';
import { BRAND } from '../../lib/site';
import { pageListJsonLd, ogMeta } from '../../lib/jsonld';
import { IconArrow, JsonLd } from '../../components/Common';
import { CtaBox } from '../../components/Fr';

// WEBBLOG 목록 title·description (seo-meta: 지역 + 검색어, 40자·72~80자)
const WB_LIST = ['천안·아산·청주·충주·세종·대전 펫샵 창업·애견샵 창업 | 도로시펫', '천안·아산·청주·충주·서산·당진·세종·대전 펫샵 창업·애견샵 창업·강아지분양 창업·소자본창업·프랜차이즈 창업. 도로시펫 가맹 본사'];
export function generateMetadata(): Metadata {
  if (process.env.WEBBLOG) return { ...ogMeta(WB_LIST[0], WB_LIST[1], '/blog/', 'blog'), alternates: { canonical: '/blog/', types: { 'application/rss+xml': [{ url: '/rss.xml', title: `${BRAND} 블로그` }] } } };
  const m = ogMeta(`${BRAND} 창업 가이드 | 분양샵 창업 준비 글`, `${BRAND} 가맹 본사가 정리한 반려동물 분양샵 창업 준비 글. 입지, 인허가, 운영, 가맹 상담 전에 알아 둘 것.`, '/blog/', 'home');
  return getPosts().length ? m : { ...m, robots: { index: false, follow: true } }; // 공개된 글이 없으면 빈 목록을 색인하지 않는다
}

export default function Blog() {
  const posts = getPosts();
  return (
    <main className="g">
      <JsonLd data={pageListJsonLd(`${BRAND} 창업 가이드`, posts.map((p) => ({ name: p.title, path: postEncPath(p), image: `/og/blog-${p.slug}.jpg` })))} />
      <section className="g-hero small">
        <div className="wrap g-hero-in">
          <p className="g-badge">FRANCHISE GUIDE</p>
          <h1 className="g-title">창업 가이드</h1>
          <p className="g-lead">반려동물 분양샵 창업을 준비하며 자주 묻는 것들을 {BRAND} 가맹 본사가 정리했습니다.</p>
        </div>
      </section>
      <section className="g-sec">
        <div className="wrap">
          {posts.length === 0 ? <p className="g-empty">첫 글을 준비하고 있습니다.</p> : (
            <ul className={process.env.WEBBLOG ? 'g-posts thumb' : 'g-posts'}>
              {posts.map((p) => (
                <li key={p.slug}>
                  <Link href={postPath(p)}>
                    {process.env.WEBBLOG && <img src={`/og/blog-${p.slug}.jpg`} alt={p.keyword || p.title} width={1200} height={630} loading="lazy" />}
                    <small>{p.date.replace(/-/g, '.')}</small>
                    <b>{p.title}</b>
                    <span>{p.description}</span>
                    <IconArrow />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
      <CtaBox eyebrow="본사 방문 상담 · 전화로 미팅 예약" title={<>글로 다 담지 못한 것은<br />본사에서 직접 확인하세요</>} sub="전화로 미팅을 잡고 부산 사상구 본사 매장을 직접 본 뒤 상담합니다." />
    </main>
  );
}
