import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:net";

const required = [
  ["first-tattoo-ideas", "first tattoo ideas"],
  ["small-first-tattoo-ideas", "small first tattoo ideas"],
  ["first-tattoo-placement", "first tattoo placement"],
  ["first-tattoo-size", "first tattoo size"]
];

const expectedSiteUrl = "https://www.inkfirsttattoo.art";
const expectedUrls = {
  "first-tattoo-ideas": "https://www.inkfirsttattoo.art/guides/first-tattoo-ideas",
  "small-first-tattoo-ideas": "https://www.inkfirsttattoo.art/guides/small-first-tattoo-ideas",
  "first-tattoo-placement": "https://www.inkfirsttattoo.art/guides/first-tattoo-placement",
  "first-tattoo-size": "https://www.inkfirsttattoo.art/guides/first-tattoo-size"
};

const {
  buildGuideArticleJsonLd,
  buildGuideMetadata,
  siteUrl,
  guideSlugs,
  guidesBySlug
} = await import("../guide-catalog.mjs");

assert.equal(siteUrl, expectedSiteUrl);
assert.deepEqual(guideSlugs, required.map(([slug]) => slug));

const expectedSitemapUrls = [
  siteUrl,
  ...guideSlugs.map((slug) => `${siteUrl}/guides/${slug}`),
  `${siteUrl}/privacy`,
  `${siteUrl}/terms`,
  `${siteUrl}/refunds`,
  `${siteUrl}/acceptable-use`
];
const sitemap = await readFile("sitemap.xml", "utf8");
const robots = await readFile("robots.txt", "utf8");
assert.match(robots, new RegExp(`Sitemap: ${escapeRegExp(expectedSiteUrl)}/sitemap\\.xml`));
assert.doesNotMatch(`${sitemap}\n${robots}`, /tattoo-pink\.vercel\.app/);
assert.deepEqual(
  [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]),
  expectedSitemapUrls
);
assert.match(await readFile("app/robots.ts", "utf8"), /guideSlugs/);
assert.match(await readFile("app/sitemap.ts", "utf8"), /guideSlugs/);

for (const [slug, keyword] of required) {
  const guide = guidesBySlug[slug];
  assert.ok(guide, `registry includes ${slug}`);
  assert.equal(guide.slug, slug);
  assert.equal(guide.url, expectedUrls[slug]);
  assert.ok(guide.title);
  assert.ok(guide.headline);
  assert.ok(guide.description);
  assert.equal(guide.primaryKeyword, keyword);
  assert.equal(guide.htmlFile, `guides/${slug}.html`);
  const expectedPromptCount = ["first-tattoo-ideas", "small-first-tattoo-ideas"].includes(slug) ? 6 : 3;
  assert.equal(guide.prompts.length, expectedPromptCount);
  assert.equal(new Set(guide.prompts).size, expectedPromptCount);

  assert.deepEqual(buildGuideMetadata(guide), {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: guide.url },
    openGraph: {
      type: "article",
      title: guide.title,
      description: guide.description,
      url: guide.url,
      siteName: "InkFirst"
    }
  });
  assert.deepEqual(buildGuideArticleJsonLd(guide), {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.headline,
    description: guide.description,
    mainEntityOfPage: guide.url,
    publisher: {
      "@type": "Organization",
      name: "InkFirst",
      url: siteUrl
    }
  });

  const html = await readFile(`guides/${slug}.html`, "utf8");
  assert.match(html, new RegExp(`<link rel="canonical" href="${escapeRegExp(guide.url)}">`));
  assert.match(html, new RegExp(`<meta property="og:url" content="${escapeRegExp(guide.url)}">`));
  assert.match(html, new RegExp(`"mainEntityOfPage":"${escapeRegExp(guide.url)}"`));
  assert.match(html, new RegExp(`"url":"${escapeRegExp(siteUrl)}"`));
  assert.doesNotMatch(html, /tattoo-pink\.vercel\.app/);
  assert.match(html, /<link rel="stylesheet" href="\/styles\.css">/);
  assert.match(html, /<body class="guide-body">/);
  assert.match(html, /<main class="guide-page"(?: id="(?:small-first-tattoo|first-tattoo-size)-guide")?>/);
  assert.match(html, new RegExp(`<h1>[^<]*${escapeRegExp(keyword)}[^<]*</h1>`, "i"));
  assert.equal((html.match(/<h1\b/gi) ?? []).length, 1);
  assert.equal((html.match(/data-guide-prompt-value/g) ?? []).length, expectedPromptCount);
  assert.equal((html.match(/data-copy-guide-prompt/g) ?? []).length, expectedPromptCount);
  for (const prompt of guide.prompts) {
    assert.match(html, new RegExp(escapeRegExp(prompt)));
  }
  assert.match(html, /class="guide-primary-cta" href="\/#generator"/);
  assert.match(html, /Create your tattoo idea/);
  assert.match(html, /<script src="\/guide-prompts\.js" defer><\/script>/);
  assert.match(html, /creative reference material/i);
  assert.match(html, /qualified tattoo artist/i);
  assert.match(html, /<nav class="guide-related" aria-label="First Tattoo Guides">/);
  assert.doesNotMatch(html, /artist can (help adapt|assess|advise|make the final)/i);
  assert.doesNotMatch(html, /medical|pain|aftercare|healing|needle|machine|ink depth|guarantee/i);
}

const server = await readFile("server.mjs", "utf8");
assert.match(server, /guideSlugs\.includes\(guideSlug\)/);
assert.match(server, /join\("guides", `\$\{guideSlug\}` \+ "\.html"\)/);
assert.doesNotMatch(server, /url\.pathname\.startsWith\("\/guides\/"\)/);

const page = await readFile("app/guides/[slug]/page.tsx", "utf8");
assert.match(page, /export function generateStaticParams/);
assert.match(page, /export async function generateMetadata/);
assert.match(page, /notFound\(\)/);
assert.match(page, /guidesBySlug\[slug\]/);
const metadataFunction = page.slice(
  page.indexOf("export async function generateMetadata"),
  page.indexOf("export default async function GuidePage")
);
assert.match(metadataFunction, /if \(!guide\) notFound\(\);/);
assert.match(metadataFunction, /buildGuideMetadata\(guide\)/);
assert.match(page, /buildGuideArticleJsonLd\(guide\)/);
assert.match(page, /type="application\/ld\+json"/);
assert.match(page, /src="\/guide-prompts\.js"/);

const placementGuide = await readFile("guides/first-tattoo-placement.html", "utf8");
assert.match(placementGuide, /visibility preference/i);
assert.match(placementGuide, /body flow/i);
assert.match(placementGuide, /future tattoo space/i);
assert.match(placementGuide, /clothing coverage/i);
assert.match(placementGuide, /design orientation/i);
assert.doesNotMatch(placementGuide, /[\u2018\u2019]/);

const sizeGuide = await readFile("guides/first-tattoo-size.html", "utf8");
assert.match(sizeGuide, /readable detail/i);
assert.match(sizeGuide, /placement area/i);
assert.match(sizeGuide, /size preference/i);
assert.match(sizeGuide, /future design space/i);

const ideasGuide = await readFile("guides/first-tattoo-ideas.html", "utf8");
const expectedFirstIdeaMetadata = {
  title: "First Tattoo Ideas: How to Choose a Meaningful Design | InkFirst",
  headline: "First Tattoo Ideas: 6 Meaningful Designs and How to Choose",
  description: "Explore six meaningful first tattoo ideas, compare simple and expressive designs, and learn how to choose a personal concept to discuss with your tattoo artist."
};
const expectedFirstIdeaPrompts = [
  "a continuous mountain ridgeline rising toward one small eight-point north star, representing independence and finding direction",
  "one complete ginkgo leaf with a gently split fan shape and one short curved stem, representing growth through change",
  "one complete swallow in side flight with both wings and its forked tail fully visible, representing freedom and returning home",
  "a compact vintage camera outline with one simple line extending from it into a short winding path, representing photography, memory, and travel",
  "a small open doorway with one rising sun line visible beyond it, representing a new beginning without using words",
  "two incomplete intersecting circles with one small solid dot centered in their overlap, representing connection and balance"
];
const expectedFirstIdeaAssets = [
  ["mountain-north-star-concept-v1.webp", "1200", "600", "Fine-line mountain ridge and north star tattoo concept representing direction"],
  ["ginkgo-leaf-concept-v1.webp", "1200", "1200", "Minimalist single ginkgo leaf tattoo concept representing change and growth"],
  ["swallow-flight-concept-v1.webp", "1200", "800", "Fine-line complete swallow in flight tattoo concept with a clear silhouette"],
  ["camera-path-concept-v1.webp", "1200", "800", "Minimalist camera and winding path tattoo concept representing memory and travel"],
  ["open-doorway-sunrise-concept-v1.webp", "800", "1200", "Minimalist open doorway and rising sun tattoo concept representing a new beginning"],
  ["intersecting-circles-concept-v1.webp", "1200", "800", "Geometric intersecting circles tattoo concept representing connection and balance"]
];
assert.equal(guidesBySlug["first-tattoo-ideas"].title, expectedFirstIdeaMetadata.title);
assert.equal(guidesBySlug["first-tattoo-ideas"].headline, expectedFirstIdeaMetadata.headline);
assert.equal(guidesBySlug["first-tattoo-ideas"].description, expectedFirstIdeaMetadata.description);
assert.match(ideasGuide, new RegExp(`<title>${escapeRegExp(expectedFirstIdeaMetadata.title)}</title>`));
assert.match(ideasGuide, new RegExp(`<meta name="description" content="${escapeRegExp(expectedFirstIdeaMetadata.description)}">`));
assert.match(ideasGuide, new RegExp(`<meta property="og:title" content="${escapeRegExp(expectedFirstIdeaMetadata.title)}">`));
assert.match(ideasGuide, new RegExp(`<meta property="og:description" content="${escapeRegExp(expectedFirstIdeaMetadata.description)}">`));
assert.match(ideasGuide, new RegExp(`<h1>${escapeRegExp(expectedFirstIdeaMetadata.headline)}</h1>`));
assert.match(ideasGuide, new RegExp(`"headline":"${escapeRegExp(expectedFirstIdeaMetadata.headline)}"`));
assert.match(ideasGuide, new RegExp(`"description":"${escapeRegExp(expectedFirstIdeaMetadata.description)}"`));
assert.deepEqual(guidesBySlug["first-tattoo-ideas"].prompts, expectedFirstIdeaPrompts);
assert.equal((ideasGuide.match(/data-guide-choice-row/g) ?? []).length, 6);
assert.equal((ideasGuide.match(/data-guide-case/g) ?? []).length, 6);
assert.equal((ideasGuide.match(/AI-generated tattoo concept/g) ?? []).length, 6);
assert.equal((ideasGuide.match(/data-use-guide-prompt/g) ?? []).length, 6);
for (const [asset, width, height, alt] of expectedFirstIdeaAssets) {
  assert.match(
    ideasGuide,
    new RegExp(`<img src="/assets/guides/first-tattoo-ideas/${asset}" alt="${alt}" width="${width}" height="${height}" loading="lazy">`)
  );
}
for (const prompt of expectedFirstIdeaPrompts) {
  assert.match(ideasGuide, new RegExp(escapeRegExp(prompt)));
}
const ideasContent = ideasGuide.slice(
  ideasGuide.indexOf('<section class="guide-content-card">'),
  ideasGuide.indexOf('<section class="guide-prompts"')
);
const ideasRelated = ideasGuide.slice(
  ideasGuide.indexOf('<nav class="guide-related"'),
  ideasGuide.indexOf("</nav>")
);
assert.match(ideasContent, /href="\/guides\/small-first-tattoo-ideas"/);
assert.match(ideasContent, /href="\/guides\/first-tattoo-size"/);
assert.match(ideasContent, /href="\/guides\/first-tattoo-placement"/);
assert.doesNotMatch(ideasRelated, /href="\/guides\/first-tattoo-ideas"/);

const home = await readFile("index.html", "utf8");
assert.match(home, new RegExp(`<link rel="canonical" href="${escapeRegExp(expectedSiteUrl)}/"\\s*/>`));
assert.match(
  home,
  /<meta name="google-site-verification" content="VUSzVZSCZ-fcwsZEULs577zlphOnO_RK3rm6PQPI3bg" \/>/
);
assert.match(home, new RegExp(`<meta property="og:url" content="${escapeRegExp(expectedSiteUrl)}/"\\s*/>`));
assert.match(home, new RegExp(`"url": "${escapeRegExp(expectedSiteUrl)}"`));
assert.doesNotMatch(home, /tattoo-pink\.vercel\.app/);
assert.match(home, /<section class="guides-section" id="guides">/);
assert.match(home, /<a href="\/guides\/first-tattoo-ideas">First Tattoo Ideas<\/a>/);
assert.match(home, /<a href="\/guides\/small-first-tattoo-ideas">Small Tattoo Ideas<\/a>/);
assert.doesNotMatch(home, /<a href="#generator">(?:First Tattoo Ideas|Small Tattoo Ideas)<\/a>/);
assert.ok(home.indexOf('id="use-cases"') < home.indexOf('id="guides"'));
assert.ok(home.indexOf('id="guides"') < home.indexOf('id="styles"'));
for (const slug of guideSlugs) {
  assert.match(home, new RegExp(`href="/guides/${slug}"`));
}
assert.match(home, /href="#guides">Guides<\/a>/);
assert.match(home, /href="\/guides\/first-tattoo-ideas">First Tattoo Guides<\/a>/);

for (const stylesheetPath of ["app/globals.css", "styles.css"]) {
  const stylesheet = await readFile(stylesheetPath, "utf8");
  for (const selector of [
    ".guides-section",
    ".guides-grid",
    ".guide-card",
    ".guide-page",
    ".guide-content-card",
    ".guide-prompt-grid",
    ".guide-prompt-card",
    ".guide-primary-cta",
    ".guide-related"
  ]) {
    assert.match(stylesheet, new RegExp(`\\${selector}`));
  }
  assert.match(stylesheet, /@media \(max-width: 720px\) \{[\s\S]*?\.guides-grid/);
  assert.match(stylesheet, /@media \(max-width: 720px\) \{[\s\S]*?\.guide-prompt-grid/);
  assert.match(
    stylesheet,
    /\.guide-content-card,[\s\S]*?\.guide-generator-card \{[\s\S]*?min-width: 0;/
  );
}

const promptScript = await readFile("public/guide-prompts.js", "utf8");
assert.match(promptScript, /navigator\.clipboard\.writeText/);
assert.match(promptScript, /data-copy-guide-prompt/);
assert.match(promptScript, /data-guide-prompt-value/);
assert.match(promptScript, /inkfirst:guide-generator-entry/);
assert.match(promptScript, /window\.location\.assign/);

const homepageScript = await readFile("script.js", "utf8");
assert.match(homepageScript, /function applyGuidePrefill\(\)/);
assert.match(homepageScript, /inkfirst:guide-prefill-applied/);

const layout = await readFile("app/layout.tsx", "utf8");
assert.match(layout, new RegExp(`metadataBase: new URL\\("${escapeRegExp(expectedSiteUrl)}"\\)`));
assert.match(layout, /verification:\s*\{\s*google:\s*"VUSzVZSCZ-fcwsZEULs577zlphOnO_RK3rm6PQPI3bg"\s*\}/);

const appHome = await readFile("app/page.tsx", "utf8");
assert.match(appHome, new RegExp(`url: "${escapeRegExp(expectedSiteUrl)}"`));

const port = await reservePort();
const staticServer = spawn(process.execPath, ["server.mjs"], {
  cwd: process.cwd(),
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"]
});

try {
  await waitForServer(`http://127.0.0.1:${port}/guides/first-tattoo-ideas`);

  for (const slug of guideSlugs) {
    const response = await fetch(`http://127.0.0.1:${port}/guides/${slug}`);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("content-type") ?? "", /text\/html/);
    const html = await response.text();
    assert.match(html, /class="[^"]*\bguide-prompt-grid\b[^"]*"/);
    assert.match(html, /class="guide-primary-cta" href="\/#generator"/);
  }

  const stylesheetResponse = await fetch(`http://127.0.0.1:${port}/styles.css`);
  assert.equal(stylesheetResponse.status, 200);
  assert.match(stylesheetResponse.headers.get("content-type") ?? "", /text\/css/);

  for (const [asset] of expectedFirstIdeaAssets) {
    const imageResponse = await fetch(`http://127.0.0.1:${port}/assets/guides/first-tattoo-ideas/${asset}`);
    assert.equal(imageResponse.status, 200);
    assert.match(imageResponse.headers.get("content-type") ?? "", /image\/webp/);
  }

  const scriptResponse = await fetch(`http://127.0.0.1:${port}/guide-prompts.js`);
  assert.equal(scriptResponse.status, 200);
  assert.match(scriptResponse.headers.get("content-type") ?? "", /text\/javascript/);

  const sitemapResponse = await fetch(`http://127.0.0.1:${port}/sitemap.xml`);
  assert.equal(sitemapResponse.status, 200);
  assert.deepEqual(
    [...(await sitemapResponse.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]),
    expectedSitemapUrls
  );

  const robotsResponse = await fetch(`http://127.0.0.1:${port}/robots.txt`);
  assert.equal(robotsResponse.status, 200);
  assert.match(await robotsResponse.text(), new RegExp(`Sitemap: ${escapeRegExp(expectedSiteUrl)}/sitemap\\.xml`));

  const missingGuideResponse = await fetch(`http://127.0.0.1:${port}/guides/not-a-guide`);
  assert.equal(missingGuideResponse.status, 404);
} finally {
  staticServer.kill();
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function reservePort() {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const port = address.port;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer(url) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error("Static server did not start in time");
}

console.log("first tattoo guide contracts passed");
