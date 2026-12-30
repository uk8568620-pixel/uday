import { PLATFORM_CONFIG } from '../../config/creator';

const HERO_IMAGE = '/src/assets/images/achievers_hero_backdrop_1798649255717.jpg';

export function AboutView() {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#050914]">
        <img
          src={HERO_IMAGE}
          alt="ACHIEVERS architectural learning atmosphere"
          referrerPolicy="no-referrer"
          className="h-56 w-full object-cover opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#050914] via-[#050914]/70 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-8">
          <p className="text-xs font-medium text-blue-300">
            {PLATFORM_CONFIG.productName} {PLATFORM_CONFIG.version} · {PLATFORM_CONFIG.category}
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            {PLATFORM_CONFIG.tagline}
          </h2>
        </div>
      </section>

      {/* About the Platform */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 sm:p-8 space-y-3">
        <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
          About the Platform
        </h3>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {PLATFORM_CONFIG.productName} brings together concept tutoring, written answer evaluation,
          timed examination practice, adaptive spaced-repetition revision, deep focus sessions,
          planning, digital notes, and real performance analytics inside one calm, cohesive workspace.
        </p>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Built to reduce scattered apps and guesswork, every workflow connects together: missed
          questions feed directly into your Revision Engine, tutor explanations save straight to
          your Study Library, and focus blocks update your daily goals and analytics automatically.
        </p>
      </section>

      {/* Founder & Creator — Strictly sourced from central config, zero invented biography */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 sm:p-8">
        <p className="text-xs font-medium text-blue-600 dark:text-cyan-400">
          Founder & Creator
        </p>
        <h3 className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-white">
          {PLATFORM_CONFIG.founderAttribution}
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          {PLATFORM_CONFIG.founderRole}.
        </p>
      </section>

      {/* Mission & Vision */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-2.5">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Our Mission
          </h3>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {PLATFORM_CONFIG.mission}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1221] p-6 space-y-2.5">
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Our Vision
          </h3>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {PLATFORM_CONFIG.vision}
          </p>
        </div>
      </section>

      {/* Footer Credit */}
      <footer className="border-t border-slate-200 dark:border-slate-800 pt-6 pb-4 text-center text-xs text-slate-500 dark:text-slate-400">
        {PLATFORM_CONFIG.footerCredit}
      </footer>
    </div>
  );
}
