import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mrkBusiness,
  isValidAbnFormat,
  formatIndicativeRateHeadline,
  getMandatoryRateDisclaimer,
} from './business';
import { MRK_SERVICES } from '../content/services';
import { MRK_SERVICE_AREAS } from '../content/service-areas';
import { MRK_FAQS } from '../content/faqs';
import {
  resolveRouteSeo,
  generateSitemapXml,
  generateRobotsTxt,
  buildMovingCompanyJsonLd,
  buildFaqPageJsonLd,
  calculateScrollProgress,
} from '../lib/seo';
import { TRUST_BANNER_ITEMS } from '../components/brand/TrustBanner';

test('MRK business identity matches exact owner-supplied specification', () => {
  assert.equal(mrkBusiness.brandName, 'MRK Removals Adelaide');
  assert.equal(mrkBusiness.ownerContactName.value, 'Mubashar Riaz');
  assert.equal(mrkBusiness.phoneDisplay, '0423 653 342');
  assert.equal(mrkBusiness.phoneHref, 'tel:+61423653342');
  assert.equal(mrkBusiness.enquiryEmail, 'mkremovalsadelaide@gmail.com');
  assert.equal(mrkBusiness.enquiryEmailHref, 'mailto:mkremovalsadelaide@gmail.com');
  assert.equal(mrkBusiness.domain, 'mrkremovalsadelaide.com.au');
  assert.equal(mrkBusiness.canonicalOrigin, 'https://mrkremovalsadelaide.com.au');
  assert.equal(mrkBusiness.bookingMode, 'quote-only');
});

test('Owner-supplied ABN 95 685 822 473 is preserved and passes 11-digit checksum format', () => {
  assert.equal(mrkBusiness.abn.value, '95 685 822 473');
  assert.equal(mrkBusiness.abn.approvalStatus, 'supplied');
  assert.equal(isValidAbnFormat(mrkBusiness.abn.value), true);
  assert.equal(isValidAbnFormat('12 345 678 901'), false);
});

test('Indicative hourly rate preserves AUD $130-$135 range with GST included and package rules unconfirmed', () => {
  const rate = mrkBusiness.indicativeHourlyAUD.value;
  assert.equal(rate.min, 130);
  assert.equal(rate.max, 135);
  assert.equal(rate.currency, 'AUD');
  assert.equal(rate.unit, 'hour');
  assert.equal(rate.gst, 'included');
  assert.equal(rate.minimumHours, '3 hours');
  assert.equal(rate.callOutFee, '1 hour');
  assert.equal(rate.package, 'unconfirmed');
  assert.equal(
    formatIndicativeRateHeadline(),
    'Indicative hourly rates: $130–$135. Request a quote for your move.'
  );
  assert.ok(getMandatoryRateDisclaimer().includes('Rates include GST')
  );
  assert.ok(
    getMandatoryRateDisclaimer().includes('3-hour minimum plus a 1-hour call-out fee'));
});

test('Zero HF Removals or Noor Removals brand leakage across all content, config, and SEO outputs', () => {
  const serializedPayload = JSON.stringify({
    mrkBusiness,
    services: MRK_SERVICES,
    areas: MRK_SERVICE_AREAS,
    faqs: MRK_FAQS,
    homeSeo: resolveRouteSeo('/'),
    sitemap: generateSitemapXml(),
    robots: generateRobotsTxt(),
  });

  const forbiddenPatterns = [
    /hf\s*removals/i,
    /hfremovalsadelaide/i,
    /noor\s*removals/i,
    /noorremovals/i,
    /muhammad\s*rasheed/i,
    /20\s*prunus\s*ave/i,
    /elizabeth\s*vale\s*operations/i,
    /moving\s*made\s*easy\s*with\s*us/i,
  ];

  for (const pattern of forbiddenPatterns) {
    assert.equal(
      pattern.test(serializedPayload),
      false,
      `Forbidden reference identity pattern matched: ${pattern.toString()}`
    );
  }
});

test('Structured data omits unverified aggregateRating, review, and PostalAddress', () => {
  const jsonLd = buildMovingCompanyJsonLd() as Record<string, unknown>;
  assert.equal(jsonLd.name, 'MRK Removals Adelaide');
  assert.equal(jsonLd.url, 'https://mrkremovalsadelaide.com.au');
  assert.equal('aggregateRating' in jsonLd, false);
  assert.equal('review' in jsonLd, false);
  assert.equal('address' in jsonLd, false);
});

test('Structured data priceRange matches the published indicative hourly rate', () => {
  const jsonLd = buildMovingCompanyJsonLd() as Record<string, unknown>;
  const { min, max } = mrkBusiness.indicativeHourlyAUD.value;
  assert.equal(jsonLd.priceRange, `$${min}–$${max} per hour (incl. GST)`);
  assert.ok(String(jsonLd.priceRange).length < 100, 'priceRange must stay under 100 characters');
  assert.ok(formatIndicativeRateHeadline().includes(`$${min}–$${max}`), 'priceRange must match the visible headline rate');
});

test('All service and service-area slugs are unique and resolve valid SEO metadata', () => {
  const serviceSlugs = new Set(MRK_SERVICES.map((s) => s.slug));
  assert.equal(serviceSlugs.size, MRK_SERVICES.length);

  const areaSlugs = new Set(MRK_SERVICE_AREAS.map((a) => a.slug));
  assert.equal(areaSlugs.size, MRK_SERVICE_AREAS.length);

  for (const service of MRK_SERVICES) {
    const seo = resolveRouteSeo(`/services/${service.slug}`);
    assert.equal(seo.title, service.seoTitle);
    assert.equal(seo.description, service.seoDescription);
    assert.equal(seo.canonicalUrl, `https://mrkremovalsadelaide.com.au/services/${service.slug}`);
  }
});

test('FAQPage JSON-LD structured data maps all MRK FAQs accurately with Question and Answer entities', () => {
  const faqSchema = buildFaqPageJsonLd();
  assert.equal(faqSchema['@context'], 'https://schema.org');
  assert.equal(faqSchema['@type'], 'FAQPage');
  assert.equal(faqSchema.mainEntity.length, MRK_FAQS.length);
  assert.equal(faqSchema.mainEntity[0]['@type'], 'Question');
  assert.equal(faqSchema.mainEntity[0].name, MRK_FAQS[0].question);
  assert.equal(faqSchema.mainEntity[0].acceptedAnswer['@type'], 'Answer');
  assert.equal(faqSchema.mainEntity[0].acceptedAnswer.text, MRK_FAQS[0].answer);
});

test('calculateScrollProgress computes clamped reading progress percentage [0..100]', () => {
  assert.equal(calculateScrollProgress(0, 2000, 1000), 0);
  assert.equal(calculateScrollProgress(500, 2000, 1000), 50);
  assert.equal(calculateScrollProgress(1000, 2000, 1000), 100);
  assert.equal(calculateScrollProgress(1200, 2000, 1000), 100);
  assert.equal(calculateScrollProgress(0, 800, 1000), 0);
});

test('TRUST_BANNER_ITEMS defines the 4 core confidence pillars with icons', () => {
  assert.equal(TRUST_BANNER_ITEMS.length, 4);
  assert.deepEqual(
    TRUST_BANNER_ITEMS.map((item) => item.title),
    ['Owner-Led Service', 'Adelaide Local', 'Transparent Quotes', '$1M Insurance Cover']
  );
  for (const item of TRUST_BANNER_ITEMS) {
    assert.ok(typeof item.Icon === 'function' || typeof item.Icon === 'object');
    assert.ok(item.description.length > 20);
  }
});


test('owner-confirmed terms are published consistently and image captions stay empty', async () => {
  const fs = await import('node:fs');
  const pages = ['src/pages/HomePage.tsx', 'src/pages/ServiceDetailPage.tsx', 'src/pages/PricingPage.tsx'];
  for (const p of pages) {
    assert.ok(!/illustrative/i.test(fs.readFileSync(p, 'utf-8')), `${p} must not label images as illustrative`);
  }
  assert.equal(mrkBusiness.insurance?.value.wording, '$1 million insurance coverage');
  assert.ok(/3-hour minimum plus a 1-hour call-out fee/.test(getMandatoryRateDisclaimer()));
});
