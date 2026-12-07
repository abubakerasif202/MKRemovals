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

test('office hero ships lighter mobile sources without changing the desktop fallback', async ({ request }) => {
  const response = await request.get('/services/office-commercial-relocations');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  const officeHero = [...html.matchAll(/<picture\b[^>]*>[\s\S]*?<\/picture>/gi)]
    .find(([picture]) => picture.includes('mrk_s_seamless_adelaide_office_move-960.webp'))?.[0] ?? '';
  for (const format of ['avif', 'webp']) {
    expect(officeHero).toContain(`media="(max-width: 767px)" type="image/${format}"`);
    for (const width of [420, 640, 960, 1152]) {
      const asset = `/assets/photography/mrk_office_banner_mobile-${width}.${format}`;
      expect(officeHero).toContain(`${asset} ${width}w`);
      const mobile = await request.get(asset);
      expect(mobile.ok()).toBeTruthy();
      expect(mobile.headers()['content-type']).toContain(`image/${format}`);
      if (width === 960) {
        const desktop = await request.get(`/assets/photography/mrk_s_seamless_adelaide_office_move-960.${format}`);
        expect(desktop.ok()).toBeTruthy();
        expect((await mobile.body()).length).toBeLessThan((await desktop.body()).length * (format === 'avif' ? 0.7 : 0.85));
      }
    }
  }
});
