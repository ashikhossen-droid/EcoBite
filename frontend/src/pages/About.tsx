import { Link } from 'react-router-dom';
import { Clock, HeartHandshake, Leaf, ShieldCheck, TrendingDown } from 'lucide-react';

const PRICING_SCHEDULE = [
  { window: 'More than 4 hours before closing', discount: '0% OFF' },
  { window: 'Over 2 hours, up to 4 hours left', discount: '20% OFF' },
  { window: 'Over 1 hour, up to 2 hours left', discount: '35% OFF' },
  { window: 'Over 30 minutes, up to 1 hour left', discount: '50% OFF' },
  { window: 'Up to 30 minutes before closing', discount: '60% OFF' },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-fresh-green/10 px-3 py-1 text-xs font-semibold text-primary-green">
          <Leaf className="h-3.5 w-3.5 text-fresh-green" aria-hidden="true" />
          Our Mission
        </span>
        <h1 className="mt-3 text-3xl font-bold text-dark-text sm:text-4xl">
          Turning Closing-Time Surplus into Community Value
        </h1>
        <p className="mt-3 text-base leading-relaxed text-dark-text/80">
          Every evening, bakeries, restaurants, and kitchens across Dhaka have wholesome, freshly
          prepared meals left unsold at closing time. EcoBite helps food businesses recover costs
          while making quality food affordable for students, families, and verified charities.
        </p>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-primary-green">
            <TrendingDown className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            <h2 className="text-xl font-bold text-dark-text">Dynamic Pricing Engine</h2>
          </div>
          <p className="text-sm text-dark-text/75">
            Prices drop automatically across five transparent time windows until closing, never
            falling below the restaurant&apos;s minimum floor price.
          </p>
          <ul className="space-y-2 text-sm">
            {PRICING_SCHEDULE.map((tier) => (
              <li
                key={tier.window}
                className="flex items-center justify-between rounded-lg bg-soft-bg px-3 py-2"
              >
                <span className="flex items-center gap-2 text-dark-text/85">
                  <Clock className="h-3.5 w-3.5 text-primary-green" aria-hidden="true" />
                  {tier.window}
                </span>
                <span className="shrink-0 whitespace-nowrap rounded-full bg-discount-gold px-2.5 py-0.5 text-xs font-bold text-dark-text">
                  {tier.discount}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 text-primary-green">
            <HeartHandshake className="h-5 w-5 text-fresh-green" aria-hidden="true" />
            <h2 className="text-xl font-bold text-dark-text">Verified NGO Donations</h2>
          </div>
          <p className="text-sm leading-relaxed text-dark-text/75">
            Restaurants can donate remaining portions directly to verified NGOs operating in the
            same Dhaka neighborhood, complete with a food-safety deadline (<span className="font-mono">safe_until</span>).
          </p>
          <div className="rounded-xl bg-soft-bg p-4 text-sm text-dark-text/80 space-y-2">
            <p className="flex items-center gap-2 font-semibold text-primary-green">
              <ShieldCheck className="h-4 w-4 text-fresh-green" aria-hidden="true" />
              Trust &amp; Cash-on-Pickup Simplicity
            </p>
            <p>
              No online wallets or hidden fees: customers receive a unique 6-digit pickup code and
              pay exact snapshot cash when collecting at the restaurant.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/marketplace"
              className="inline-flex min-h-[42px] items-center rounded-lg bg-primary-green px-5 py-2 text-sm font-semibold text-white transition hover:bg-primary-green/90"
            >
              Browse Marketplace
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-[42px] items-center rounded-lg border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-dark-text transition hover:bg-soft-bg"
            >
              Partner With EcoBite
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
