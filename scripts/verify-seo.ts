/**
 * Build-time SEO guard. Runs after prerender and FAILS the build when the output
 * contradicts the indexing mode the environment resolved to.
 *
 *   production mode (VERCEL_ENV=production, or MRK_EXPECT_INDEXABLE=true):
 *     every sitemap URL must be `index, follow`, self-canonical on the canonical origin,
 *     and not disallowed by robots.production.txt.
 *   preview mode: every page must be `noindex, nofollow`; robots.preview.txt must disallow all.
 *
 * `MRK_EXPECT_INDEXABLE=true` lets an off-Vercel build (e.g. `vercel build --prebuilt`) assert
 * production output even when VERCEL_ENV is not set.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mrkBusiness } from '../src/config/business';
import {
  buildCanonicalUrl,
  getAllCanonicalPaths,
  RESTRICTED_NON_INDEXABLE_PATHS,
  resolveIndexingAuthorized,
} from '../src/lib/seo';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

export function pageFileFor(dist: string, pathname: string): string {
  return pathname === '/'
    ? path.join(dist, 'index.html')
    : path.join(dist, `${pathname.replace(/^\/+/, '')}.html`);
}

export function readMetaRobots(html: string): string | undefined {
  return html.match(/<meta\s+name=["']robots["']\s+content=["']([^"']*)["']/i)?.[1];
}

export function readCanonical(html: string): string | undefined {
  return html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']*)["']/i)?.[1];
}

function robotsDisallows(robotsTxt: string, pathname: string): boolean {
  return robotsTxt
    .split(/\r?\n/)
    .map((l) => l.match(/^\s*Disallow:\s*(\S+)/i)?.[1])
    .filter((v): v is string => Boolean(v))
    .some((rule) => pathname.startsWith(rule));
}

function readInternalPaths(html: string, pageUrl: string): string[] {
  return [...html.matchAll(/<a\b[^>]*\shref=["']([^"']+)["']/gi)].flatMap((match) => {
    const href = match[1];
    try {
      const url = new URL(href, pageUrl);
      return url.origin === mrkBusiness.canonicalOrigin ? [url.pathname] : [];
    } catch {
      return [];
    }
  });
}

function readSchemaBlocks(html: string): string[] {
  return [...html.matchAll(/<script\b[^>]*\stype=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)]
    .map(([, body]) => body.trim());
}

function hasSchemaNodes(scripts: string[]): boolean {
  return scripts.length > 0 && scripts.every((body) => {
    try {
      const value: unknown = JSON.parse(body);
      const nodes: unknown[] = Array.isArray(value) ? value : [value];
      return nodes.length > 0 && nodes.every((node) =>
        typeof node === 'object' && node !== null
        && '@context' in node && node['@context'] === 'https://schema.org'
        && ('@type' in node || '@graph' in node));
    } catch {
      return false;
    }
  });
}

export function verifyDist(dist: string, indexable: boolean, vercelJsonPath = path.join(root, 'vercel.json')): string[] {
  const errors: string[] = [];
  const read = (p: string) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf-8') : undefined);

  const sitemap = read(path.join(dist, 'sitemap.xml'));
  if (!sitemap) return [`dist/sitemap.xml is missing`];
  const xmlEnvelope = /^<\?xml version="1\.0" encoding="UTF-8"\?>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">([\s\S]*)<\/urlset>$/;
  const entries = sitemap.trim().match(xmlEnvelope)?.[1];
  if (!entries || entries.replace(/<url>\s*<loc>[^<>&]+<\/loc>\s*<changefreq>weekly<\/changefreq>\s*<priority>(?:1\.0|0\.[89])<\/priority>\s*<\/url>/g, '').trim()) {
    errors.push('sitemap.xml does not match the generated XML structure');
  }
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const canonicalPaths = getAllCanonicalPaths();
  const sitemapUrls = new Set(locs);
  const expectedUrls = new Set(canonicalPaths.map(buildCanonicalUrl));
  if (locs.length !== sitemapUrls.size) errors.push('sitemap.xml contains duplicate URLs');
  for (const loc of expectedUrls) {
    if (!sitemapUrls.has(loc)) errors.push(`sitemap.xml is missing expected URL: ${loc}`);
  }
  for (const loc of sitemapUrls) {
    if (!expectedUrls.has(loc)) errors.push(`sitemap.xml contains a non-canonical or unapproved URL: ${loc}`);
  }

  const productionRobots = read(path.join(dist, 'robots.production.txt'));
  const previewRobots = read(path.join(dist, 'robots.preview.txt'));
  if (!productionRobots) errors.push('dist/robots.production.txt is missing');
  if (!previewRobots) errors.push('dist/robots.preview.txt is missing');
  if (fs.existsSync(path.join(dist, 'robots.txt'))) {
    errors.push('dist/robots.txt must not exist (it would shadow the host-based rewrite in vercel.json)');
  }
  if (previewRobots && !/^\s*Disallow:\s*\/\s*$/im.test(previewRobots)) {
    errors.push('robots.preview.txt must contain "Disallow: /"');
  }
  if (productionRobots && /^\s*Disallow:\s*\/\s*$/im.test(productionRobots)) {
    errors.push('robots.production.txt must not contain "Disallow: /"');
  }
  if (productionRobots && !productionRobots.includes(`Sitemap: ${mrkBusiness.canonicalOrigin}/sitemap.xml`)) {
    errors.push('robots.production.txt must reference the canonical sitemap');
  }

  const expectedRobots = indexable ? 'index, follow' : 'noindex, nofollow';
  const knownPaths = new Set([...canonicalPaths, ...RESTRICTED_NON_INDEXABLE_PATHS]);
  const seenTitles = new Map<string, string>();
  const seenDescriptions = new Map<string, string>();
  const pageLinks = new Map<string, string[]>();

  for (const pathname of canonicalPaths) {
    const loc = buildCanonicalUrl(pathname);
    const file = pageFileFor(dist, pathname);
    const html = read(file);
    if (!html) {
      errors.push(`${loc}: prerendered file missing (${path.relative(root, file)})`);
      continue;
    }
    const robots = readMetaRobots(html);
    if (robots !== expectedRobots) errors.push(`${loc}: meta robots is "${robots}", expected "${expectedRobots}"`);
    const canonical = readCanonical(html);
    if (canonical !== loc) errors.push(`${loc}: canonical is "${canonical}", expected self-canonical`);
    if (productionRobots && robotsDisallows(productionRobots, pathname)) {
      errors.push(`${loc}: sitemap URL is blocked by robots.production.txt`);
    }

    const metadata = [
      { field: 'title', re: /<title>([^<]*)<\/title>/gi, seen: seenTitles },
      { field: 'description', re: /<meta\s+name=["']description["']\s+content=["']([^"']*)["']/gi, seen: seenDescriptions },
    ];
    for (const { field, re, seen } of metadata) {
      const matches = [...html.matchAll(re)];
      const value = matches[0]?.[1].trim().toLowerCase();
      if (matches.length !== 1 || !value) {
        errors.push(`${loc}: expected exactly one non-empty ${field}`);
      } else if (seen.has(value)) {
        errors.push(`${loc}: duplicate ${field} also used on ${seen.get(value)}`);
      } else {
        seen.set(value, loc);
      }
    }
    const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)];
    if (headings.length !== 1 || !headings[0][1].replace(/<[^>]*>/g, '').trim()) {
      errors.push(`${loc}: expected exactly one non-empty prerendered H1`);
    }
    const schemaBlocks = readSchemaBlocks(html);
    if (!hasSchemaNodes(schemaBlocks)) errors.push(`${loc}: missing or invalid Schema.org JSON-LD in prerendered HTML`);
    if (new Set(schemaBlocks).size !== schemaBlocks.length) errors.push(`${loc}: duplicate Schema.org JSON-LD block in prerendered HTML`);

    const links = [...new Set(readInternalPaths(html, loc))];
    pageLinks.set(pathname, links);
    for (const link of links) {
      if (!knownPaths.has(link)) errors.push(`${loc}: internal link does not match a canonical route: ${link}`);
    }
  }

  for (const pathname of RESTRICTED_NON_INDEXABLE_PATHS) {
    const file = pageFileFor(dist, pathname);
    if (readMetaRobots(read(file) ?? '') !== 'noindex, nofollow') {
      errors.push(`${pathname}: restricted prerendered page missing or not marked noindex, nofollow`);
    }
  }

  const reachable = new Set(['/']);
  for (const pathname of reachable) {
    for (const link of pageLinks.get(pathname) ?? []) {
      if (pageLinks.has(link)) reachable.add(link);
    }
  }
  for (const pathname of pageLinks.keys()) {
    if (!reachable.has(pathname)) errors.push(`${pathname}: no prerendered link path from the homepage`);
  }

  const vercelJson = read(vercelJsonPath);
  if (vercelJson) {
    const cfg = JSON.parse(vercelJson) as {
      headers?: { missing?: { type: string }[]; headers?: { key: string; value: string }[] }[];
      rewrites?: { source: string; destination: string }[];
    };
    const previewHeader = cfg.headers?.find(
      (h) => h.missing?.some((m) => m.type === 'host') && h.headers?.some((x) => x.key === 'X-Robots-Tag' && /noindex/.test(x.value)),
    );
    if (!previewHeader) errors.push('vercel.json: missing host-conditional X-Robots-Tag noindex header for non-production hosts');
    const unconditional = cfg.headers?.some((h) => !h.missing && h.headers?.some((x) => x.key === 'X-Robots-Tag'));
    if (unconditional) errors.push('vercel.json: unconditional X-Robots-Tag header would apply to production');
  }
  return errors;
}

function main() {
  const env = process.env;
  const indexable = env.MRK_EXPECT_INDEXABLE === 'true' || resolveIndexingAuthorized({ env });
  console.log(`[SEO Verify] Expecting ${indexable ? 'index, follow (production)' : 'noindex, nofollow (preview)'}`);
  const errors = verifyDist(distDir, indexable);
  if (errors.length > 0) {
    console.error(`[SEO Verify] FAILED with ${errors.length} problem(s):\n - ${errors.join('\n - ')}`);
    process.exit(1);
  }
  console.log('[SEO Verify] OK');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
