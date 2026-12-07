import { expect, test } from '@playwright/test';

test('prerender preloads the home hero only on the homepage and prioritises the office LCP image', async ({ request }) => {
  const officePath = '/services/office-commercial-relocations';
  const paths = ['/', officePath, '/quote'];
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.ok()).toBeTruthy();
    const html = await response.text();
    const head = html.split('</head>')[0];
    expect(head.match(/<link\b[^>]*\bdata-home-hero-preload\b[^>]*>/gi) ?? [])
      .toHaveLength(path === '/' ? 2 : 0);
    if (path === officePath) {
      const hero = html.match(/<img\b[^>]*\bsrc="[^"]*mrk_s_seamless_adelaide_office_move[^"]*"[^>]*>/i)?.[0] ?? '';
      expect(hero).toMatch(/\bloading="eager"/i);
      expect(hero).toMatch(/\bfetchpriority="high"/i);
    }
  }
});
