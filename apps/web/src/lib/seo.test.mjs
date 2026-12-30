import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_SRC = path.resolve(__dirname, "..");

function readSrc(rel) {
  return fs.readFileSync(path.join(WEB_SRC, rel), "utf8");
}

test("site.ts title tagline and description stay within SERP limits", () => {
  const siteSrc = readSrc("lib/site.ts");
  const name = /SITE_NAME\s*=\s*"([^"]+)"/.exec(siteSrc)?.[1];
  const tagline = /SITE_TAGLINE\s*=\s*"([^"]+)"/.exec(siteSrc)?.[1];
  const desc = /SITE_DESCRIPTION\s*=\s*\n?\s*"([^"]+)"/.exec(siteSrc)?.[1];

  assert.equal(name, "Bezell");
  assert.ok(tagline, "SITE_TAGLINE must exist");
  assert.ok(desc, "SITE_DESCRIPTION must exist");

  const homeTitle = `${name} — ${tagline}`;
  assert.ok(
    homeTitle.length >= 30 && homeTitle.length <= 60,
    `Homepage title "${homeTitle}" (${homeTitle.length} chars) must be 30–60 chars`,
  );
  assert.ok(
    desc.length >= 120 && desc.length <= 160,
    `Homepage description (${desc.length} chars) must be 120–160 chars`,
  );
});

test("all interior pages define unique createPageMetadata with valid lengths", () => {
  const routes = [
    "app/download/page.tsx",
    "app/whats-new/page.tsx",
    "app/support/page.tsx",
    "app/privacy/page.tsx",
    "app/terms/page.tsx",
  ];
  const seenTitles = new Set();
  const seenDescs = new Set();
  const seenPaths = new Set();

  for (const rel of routes) {
    const src = readSrc(rel);
    assert.match(src, /createPageMetadata\(\{/, `${rel} must use createPageMetadata`);
    const title = /createPageMetadata\(\{[\s\S]*?title:\s*"([^"]+)"/.exec(src)?.[1];
    const desc = /createPageMetadata\(\{[\s\S]*?description:\s*\n?\s*"([^"]+)"/.exec(src)?.[1];
    const routePath = /createPageMetadata\(\{[\s\S]*?path:\s*"([^"]+)"/.exec(src)?.[1];

    assert.ok(title && desc && routePath, `${rel} missing title/description/path`);
    const renderedTitle = `${title} · Bezell`;
    assert.ok(
      renderedTitle.length >= 30 && renderedTitle.length <= 60,
      `${rel} rendered title "${renderedTitle}" (${renderedTitle.length} chars) must be 30–60 chars`,
    );
    assert.ok(
      desc.length >= 120 && desc.length <= 160,
      `${rel} description (${desc.length} chars) must be 120–160 chars`,
    );
    assert.ok(!seenTitles.has(renderedTitle), `Duplicate title in ${rel}`);
    assert.ok(!seenDescs.has(desc), `Duplicate description in ${rel}`);
    assert.ok(!seenPaths.has(routePath), `Duplicate path in ${rel}`);
    seenTitles.add(renderedTitle);
    seenDescs.add(desc);
    seenPaths.add(routePath);
  }
});

test("seo.ts JSON-LD builders follow search-engine-launch anti-spam rules", () => {
  const seoSrc = readSrc("lib/seo.ts");
  assert.match(seoSrc, /"@type":\s*"WebSite"/);
  assert.match(seoSrc, /"@type":\s*"SoftwareApplication"/);
  assert.match(seoSrc, /"@type":\s*"BreadcrumbList"/);
  assert.match(seoSrc, /"@type":\s*"FAQPage"/);
  assert.doesNotMatch(
    seoSrc,
    /alternateName/i,
    "Never auto-populate alternateName without explicit brand usage",
  );
  assert.doesNotMatch(
    seoSrc,
    /AggregateRating|ratingValue|reviewCount/i,
    "Never fabricate ratings or review metrics in JSON-LD",
  );
});

test("WebSite JSON-LD is emitted only on homepage, not globally in layout.tsx", () => {
  const layoutSrc = readSrc("app/layout.tsx");
  const homeSrc = readSrc("app/page.tsx");
  assert.doesNotMatch(layoutSrc, /application\/ld\+json/);
  assert.doesNotMatch(
    layoutSrc,
    /next\/font\/google/,
    "Fonts must be self-hosted via next/font/local so CI builds never fail on Google Fonts network timeouts",
  );
  assert.match(homeSrc, /buildWebsiteJsonLd/);
  assert.match(homeSrc, /buildSoftwareApplicationJsonLd/);
});

test("robots.ts, sitemap.ts, manifest.ts, and not-found.tsx follow crawl hygiene", () => {
  const robotsSrc = readSrc("app/robots.ts");
  const sitemapSrc = readSrc("app/sitemap.ts");
  const manifestSrc = readSrc("app/manifest.ts");
  const notFoundSrc = readSrc("app/not-found.tsx");

  assert.match(robotsSrc, /disallow:\s*"\/api\/"/);
  assert.match(robotsSrc, /sitemap:\s*`\$\{SITE_URL\}\/sitemap\.xml`/);
  assert.match(sitemapSrc, /canonicalUrl\("\/"\)/);
  assert.match(manifestSrc, /name:\s*SITE_NAME/);
  assert.match(notFoundSrc, /index:\s*false/);
});
