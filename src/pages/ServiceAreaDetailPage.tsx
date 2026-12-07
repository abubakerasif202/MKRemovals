import React from 'react';
import { Phone, ArrowRight, MapPin, CheckCircle2, Clock } from 'lucide-react';
import { getServiceAreaBySlug, MRK_SERVICE_AREAS } from '../content/service-areas';
import {
  mrkBusiness,
  formatIndicativeRateHeadline,
  getMandatoryRateDisclaimer,
} from '../config/business';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { QuoteForm } from '../components/forms/QuoteForm';
import { photoSrcSet } from '../components/ui/ResponsiveImage';
import { NotFoundPage } from './NotFoundPage';

interface ServiceAreaDetailPageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export const ServiceAreaDetailPage: React.FC<ServiceAreaDetailPageProps> = ({
  slug,
  onNavigate,
}) => {
  const area = getServiceAreaBySlug(slug);

  if (!area) {
    return <NotFoundPage onNavigate={onNavigate} />;
  }

  const otherAreas = MRK_SERVICE_AREAS.filter((a) => a.slug !== area.slug).slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-14">
      <div>
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Service Areas', path: '/service-areas' },
            { name: area.title, path: `/service-areas/${area.slug}` },
          ]}
          onNavigate={onNavigate}
        />

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#33445C]">
              <span className="text-[#8A6414] font-semibold uppercase tracking-wider">{area.regionGroup}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#0B1B33]">
                Postcodes: {area.postcodes.join(', ')}
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#0B1B33] tracking-tight">
              {area.heading ?? `Removalists for ${area.title}`}
            </h1>

            <p className="text-base sm:text-lg text-[#33445C] leading-relaxed">
              {area.localMovingProfile}
            </p>

            {/* Contextual Adelaide Photography Banner */}
            <div className="relative rounded-2xl overflow-hidden border border-[#D7E0EC] h-56 sm:h-72 my-4 shadow-xl group">
              <img
                src={mrkBusiness.photographyAssets.adelaideSkylineTwilight}
                srcSet={photoSrcSet(mrkBusiness.photographyAssets.adelaideSkylineTwilight)}
                sizes="(min-width: 1280px) 795px, (min-width: 1024px) 63vw, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
                alt=""
                width={960}
                height={412}
                className="w-full h-full object-cover object-center filter brightness-110 saturate-110 transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1B33]/60 via-[#0B1B33]/10 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-white">
                <span className="font-semibold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#124FA3]" />
                  Adelaide Local Route Knowledge: {area.shortName}
                </span>
                <span className="font-mono text-[11px] text-[#8A6414]">METRO CORRIDOR</span>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs font-semibold text-[#0B1B33] mb-1.5 uppercase tracking-wider">
                Suburbs Frequently Serviced in This Corridor:
              </p>
              <p className="text-xs sm:text-sm text-[#33445C] leading-relaxed">
                {area.keySuburbs.join(' · ')}
              </p>
            </div>
          </div>

          <div className="lg:col-span-4 mrk-surface-elevated rounded-3xl p-6 sm:p-7 border border-[#D7E0EC] space-y-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#8A6414] uppercase tracking-wider">
                Moving to or from {area.shortName}?
              </p>
              <Clock className="w-4 h-4 text-[#C81036]" />
            </div>
            <p className="text-sm sm:text-base font-bold text-[#0B1B33]">{formatIndicativeRateHeadline()}</p>
            <p className="text-xs text-[#5B6B80] leading-relaxed">
              {getMandatoryRateDisclaimer()}
            </p>
            <div className="pt-2 flex flex-col gap-2.5">
              <a
                href="#area-quote-form"
                className="w-full py-3.5 px-4 rounded-xl btn-ruby text-white text-xs sm:text-sm font-bold text-center transition-all shadow-md cursor-pointer"
              >
                Quote Move in {area.shortName}
              </a>
              <a
                href={mrkBusiness.phoneHref}
                className="w-full py-2.5 px-4 rounded-xl btn-secondary text-[#0B1B33] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all"
              >
                <Phone className="w-4 h-4 text-[#C81036]" />
                <span>Call {mrkBusiness.phoneDisplay}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Local Access, Parking & Property Considerations */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 mrk-surface rounded-3xl p-6 sm:p-8 border border-[#D7E0EC] space-y-4 shadow-md">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1B33]">
            Access, Parking &amp; Loading Considerations in {area.shortName}
          </h2>
          <ul className="space-y-3 text-sm text-[#33445C]">
            {area.accessAndParkingConsiderations.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <span className="text-[#C81036] font-bold" aria-hidden="true">
                  —
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5 mrk-surface rounded-3xl p-6 sm:p-8 border border-[#D7E0EC] space-y-5 flex flex-col justify-between shadow-md">
          <div className="space-y-3">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0B1B33]">
              Typical Property Profiles
            </h2>
            <ul className="space-y-2 text-xs text-[#33445C]">
              {area.commonPropertyTypes.map((prop) => (
                <li key={prop} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#C81036] shrink-0 mt-0.5" />
                  <span>{prop}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-[#D7E0EC] space-y-1 text-xs">
            <p className="font-semibold text-[#0B1B33]">Primary Arterial Corridors:</p>
            <p className="text-[#5B6B80] leading-relaxed">{area.arterialCorridors.join(' · ')}</p>
          </div>
        </div>
      </section>

      {/* Planning Tips for this area */}
      <section className="mrk-surface-elevated rounded-3xl p-6 sm:p-8 border border-[#D7E0EC] space-y-4 shadow-md">
        <h2 className="font-display text-xl font-bold text-[#0B1B33]">
          Planning Tips for Moving Day in {area.shortName}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#33445C]">
          {area.planningTips.map((tip, idx) => (
            <div key={idx} className="bg-[#F3F7FC] rounded-2xl p-4 border border-[#D7E0EC] space-y-1">
              <span className="font-mono text-xs text-[#8A6414] font-semibold">TIP 0{idx + 1}</span>
              <p className="text-xs sm:text-sm text-[#33445C] leading-relaxed">{tip}</p>
            </div>
          ))}
        </div>
      </section>

      {area.relatedServices && (
        <section className="mrk-surface rounded-3xl p-6 sm:p-8 border border-[#D7E0EC] space-y-4 shadow-md">
          <h2 className="font-display text-xl font-bold text-[#0B1B33]">
            Choose a moving service for {area.shortName}
          </h2>
          <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-[#0B1B33]">
            {area.relatedServices.map(({ slug: serviceSlug, label }) => (
              <li key={serviceSlug}>
                <a className="inline-block py-2 underline underline-offset-4 hover:text-[#A00E2C]" href={`/services/${serviceSlug}`}>
                  {label}
                </a>
              </li>
            ))}
            <li>
              <a className="inline-block py-2 underline underline-offset-4 hover:text-[#A00E2C]" href="/pricing">
                See indicative moving prices
              </a>
            </li>
            <li>
              <a className="inline-block py-2 underline underline-offset-4 hover:text-[#A00E2C]" href="/quote">
                Request an Adelaide moving quote
              </a>
            </li>
          </ul>
        </section>
      )}

      {/* Other Adelaide Corridors */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#0B1B33]">Other Adelaide Moving Corridors</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {otherAreas.map((other) => (
            <a
              key={other.id}
              href={`/service-areas/${other.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/service-areas/${other.slug}`);
              }}
              className="mrk-surface-interactive rounded-2xl p-5 border border-[#D7E0EC] flex items-center justify-between gap-3 text-xs font-semibold text-[#0B1B33] hover:text-[#A00E2C] shadow-md"
            >
              <span>{other.title}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </a>
          ))}
        </div>
      </section>

      {/* Embedded Quote Form on Service Area Detail */}
      <section id="area-quote-form" className="scroll-mt-24 pt-4">
        <QuoteForm
          sourcePage={`/service-areas/${area.slug}`}
          initialPickupSuburb={area.keySuburbs[0] || area.shortName}
        />
      </section>
    </div>
  );
};
