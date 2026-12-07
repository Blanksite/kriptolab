import { useState } from 'react';
import {
  BookOpen,
  Cpu,
  FlaskConical,
  GraduationCap,
  Languages,
  ShieldCheck,
  Sigma,
  Sparkles,
  Table2,
  Wrench,
} from 'lucide-react';
import { AuditorPanel } from './components/AuditorPanel';
import { BenchmarkPanel } from './components/BenchmarkPanel';
import { GlossaryModal } from './components/GlossaryModal';
import { MathLabPanel } from './components/MathLabPanel';
import { ProtocolMatrixPanel } from './components/ProtocolMatrixPanel';
import { t, UI_COPY } from './i18n/translations';
import type { Lang, UiMode } from './types/kriptolab';

type ActiveTab = 'auditor' | 'benchmark' | 'matrix' | 'math';

export function App() {
  const [lang, setLang] = useState<Lang>('id');
  const [uiMode, setUiMode] = useState<UiMode>('beginner');
  const [activeTab, setActiveTab] = useState<ActiveTab>('auditor');
  const [glossaryOpen, setGlossaryOpen] = useState(false);

  const navItems: Array<{
    id: ActiveTab;
    title: { id: string; en: string };
    subtitle: { id: string; en: string };
    Icon: typeof ShieldCheck;
  }> = [
    {
      id: 'auditor',
      title: UI_COPY.tabs.auditor.title,
      subtitle: UI_COPY.tabs.auditor.subtitle,
      Icon: ShieldCheck,
    },
    {
      id: 'benchmark',
      title: UI_COPY.tabs.benchmark.title,
      subtitle: UI_COPY.tabs.benchmark.subtitle,
      Icon: Cpu,
    },
    {
      id: 'matrix',
      title: UI_COPY.tabs.matrix.title,
      subtitle: UI_COPY.tabs.matrix.subtitle,
      Icon: Table2,
    },
    {
      id: 'math',
      title: UI_COPY.tabs.math.title,
      subtitle: UI_COPY.tabs.math.subtitle,
      Icon: Sigma,
    },
  ];

  const keyFacts = [
    {
      emoji: '🛡️',
      title: { id: 'AES-256 & SHA-256 Tetap Aman', en: 'AES-256 & SHA-256 Stay Safe' },
      desc: {
        id: 'Kuantum tidak menjebol semua kripto — hanya kunci publik kurva eliptik & RSA.',
        en: 'Quantum does not break all crypto — only asymmetric elliptic curves & RSA.',
      },
    },
    {
      emoji: '⏳',
      title: { id: 'Bahaya Hari Ini: HNDL', en: 'Urgent Today: HNDL' },
      desc: {
        id: 'Data web/chat yang disadap sekarang bisa disimpan dan didekripsi di masa depan.',
        en: 'Traffic recorded passively today can be stored and decrypted years later.',
      },
    },
    {
      emoji: '⚡',
      title: { id: 'Obatnya Sudah Dipakai', en: 'Defenses Already Exist' },
      desc: {
        id: 'Chrome, Signal & Cloudflare sudah memakai Hybrid Post-Quantum hari ini.',
        en: 'Chrome, Signal & Cloudflare already deploy Hybrid Post-Quantum today.',
      },
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 bg-lab-grid text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/40 bg-gradient-to-br from-cyan-500/20 to-emerald-500/20 text-cyan-300 shadow-inner">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  {UI_COPY.brandName}
                </span>
                <span className="hidden rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 sm:inline-block">
                  FIPS 203 / 204 / 205
                </span>
              </div>
              <p className="text-xs text-slate-400">{t(UI_COPY.tagline, lang)}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Beginner vs Pro Mode Toggle */}
            <div
              className="inline-flex rounded-xl border border-slate-700/90 bg-slate-900/90 p-0.5"
              role="group"
              aria-label="Reading depth mode"
            >
              <button
                type="button"
                onClick={() => setUiMode('beginner')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  uiMode === 'beginner'
                    ? 'bg-emerald-500/20 text-emerald-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" />
                <span>{t(UI_COPY.modes.beginner, lang)}</span>
              </button>
              <button
                type="button"
                onClick={() => setUiMode('pro')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                  uiMode === 'pro'
                    ? 'bg-cyan-500/20 text-cyan-200 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>{t(UI_COPY.modes.pro, lang)}</span>
              </button>
            </div>

            {/* Glossary Trigger */}
            <button
              type="button"
              onClick={() => setGlossaryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-300" />
              <span>{t(UI_COPY.modes.glossary, lang)}</span>
            </button>

            {/* Language Toggle */}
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
        {/* Welcoming Hero Banner */}
        <section className="mb-7 rounded-2xl border border-slate-800/90 bg-gradient-to-br from-slate-900/95 via-slate-900/80 to-cyan-950/35 p-5 sm:p-7 shadow-2xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t(UI_COPY.heroBadge, lang)}</span>
              </div>
              <h1 className="mt-3.5 font-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl lg:text-[2.2rem]">
                {t(UI_COPY.heroTitle, lang)}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                {t(UI_COPY.heroSubtitle, lang)}
              </p>
            </div>

            {/* 10-Second Beginner Reality Strip */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-[440px] lg:grid-cols-1">
              {keyFacts.map((fact, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-800/90 bg-slate-950/65 px-3.5 py-2.5"
                >
                  <span className="mt-0.5 text-base leading-none">{fact.emoji}</span>
                  <div>
                    <div className="text-xs font-bold text-slate-100">{t(fact.title, lang)}</div>
                    <p className="mt-0.5 text-xs leading-snug text-slate-400">
                      {t(fact.desc, lang)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Goal-Oriented 4-Card Navigation */}
          <nav className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {navItems.map(({ id, title, subtitle, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`group flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 shadow-lg shadow-cyan-500/10'
                      : 'border-slate-800 bg-slate-950/70 hover:border-slate-600 hover:bg-slate-900/90'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition ${
                      active
                        ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-300'
                        : 'border-slate-800 bg-slate-900 text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-bold ${
                        active ? 'text-cyan-200' : 'text-slate-200 group-hover:text-white'
                      }`}
                    >
                      {t(title, lang)}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">{t(subtitle, lang)}</div>
                  </div>
                </button>
              );
            })}
          </nav>
        </section>

        {/* Active Module Content */}
        {activeTab === 'auditor' && (
          <AuditorPanel lang={lang} uiMode={uiMode} onOpenGlossary={() => setGlossaryOpen(true)} />
        )}
        {activeTab === 'benchmark' && <BenchmarkPanel lang={lang} uiMode={uiMode} />}
        {activeTab === 'matrix' && <ProtocolMatrixPanel lang={lang} uiMode={uiMode} />}
        {activeTab === 'math' && <MathLabPanel lang={lang} uiMode={uiMode} />}
      </main>

      <footer className="mt-12 border-t border-slate-800/80 bg-slate-950/90 py-6 text-center text-xs text-slate-400">
        <div className="mx-auto max-w-7xl px-4">{t(UI_COPY.footer, lang)}</div>
      </footer>

      <GlossaryModal open={glossaryOpen} onClose={() => setGlossaryOpen(false)} lang={lang} />
    </div>
  );
}

export default App;
