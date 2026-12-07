import { useState } from 'react';
import {
  Cpu,
  FlaskConical,
  Languages,
  ShieldCheck,
  Sigma,
  Table2,
  Terminal,
} from 'lucide-react';
import { AuditorPanel } from './components/AuditorPanel';
import { BenchmarkPanel } from './components/BenchmarkPanel';
import { MathLabPanel } from './components/MathLabPanel';
import { ProtocolMatrixPanel } from './components/ProtocolMatrixPanel';
import { t, UI_COPY } from './i18n/translations';
import type { Lang } from './types/kriptolab';

type ActiveTab = 'auditor' | 'benchmark' | 'matrix' | 'math';

export function App() {
  const [lang, setLang] = useState<Lang>('id');
  const [activeTab, setActiveTab] = useState<ActiveTab>('auditor');

  const navItems: Array<{
    id: ActiveTab;
    label: { id: string; en: string };
    Icon: typeof ShieldCheck;
  }> = [
    { id: 'auditor', label: UI_COPY.tabs.auditor, Icon: ShieldCheck },
    { id: 'benchmark', label: UI_COPY.tabs.benchmark, Icon: Cpu },
    { id: 'matrix', label: UI_COPY.tabs.matrix, Icon: Table2 },
    { id: 'math', label: UI_COPY.tabs.math, Icon: Sigma },
  ];

  return (
    <div className="min-h-screen bg-slate-950 bg-lab-grid text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 text-cyan-300 shadow-inner">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  {UI_COPY.brandName}
                </span>
                <span className="hidden rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 sm:inline-block">
                  FIPS 203 / 204 / 205
                </span>
              </div>
              <p className="text-[11px] text-slate-400">{t(UI_COPY.tagline, lang)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white"
              aria-label="Toggle language"
            >
              <Languages className="h-3.5 w-3.5 text-cyan-400" />
              <span className={lang === 'id' ? 'text-cyan-300' : 'text-slate-400'}>ID</span>
              <span className="text-slate-600">/</span>
              <span className={lang === 'en' ? 'text-cyan-300' : 'text-slate-400'}>EN</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Compact Hero Banner */}
        <section className="mb-6 rounded-2xl border border-slate-800/90 bg-gradient-to-br from-slate-900/90 via-slate-900/75 to-cyan-950/30 p-5 sm:p-7 shadow-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-cyan-300">
            <Terminal className="h-3.5 w-3.5" />
            <span>{t(UI_COPY.heroBadge, lang)}</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
            {t(UI_COPY.heroTitle, lang)}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {t(UI_COPY.heroSubtitle, lang)}
          </p>

          {/* Module Tabs */}
          <nav className="mt-6 flex flex-wrap gap-2">
            {navItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition sm:text-sm ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-lg shadow-cyan-500/10'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-100'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-cyan-300' : 'text-slate-500'}`} />
                  <span>{t(label, lang)}</span>
                </button>
              );
            })}
          </nav>
        </section>

        {/* Active Module Content */}
        {activeTab === 'auditor' && <AuditorPanel lang={lang} />}
        {activeTab === 'benchmark' && <BenchmarkPanel lang={lang} />}
        {activeTab === 'matrix' && <ProtocolMatrixPanel lang={lang} />}
        {activeTab === 'math' && <MathLabPanel lang={lang} />}
      </main>

      <footer className="mt-12 border-t border-slate-800/80 bg-slate-950/90 py-5 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4">{t(UI_COPY.footer, lang)}</div>
      </footer>
    </div>
  );
}

export default App;
