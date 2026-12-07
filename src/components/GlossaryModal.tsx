import { useMemo, useState } from 'react';
import { BookOpen, Lightbulb, Search, X } from 'lucide-react';
import { GLOSSARY_TERMS } from '../data/glossary';
import { t } from '../i18n/translations';
import type { Lang } from '../types/kriptolab';

interface GlossaryModalProps {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}

export function GlossaryModal({ open, onClose, lang }: GlossaryModalProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter(
      (item) =>
        t(item.term, lang).toLowerCase().includes(q) ||
        t(item.definition, lang).toLowerCase().includes(q) ||
        t(item.analogy, lang).toLowerCase().includes(q)
    );
  }, [query, lang]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'id' ? 'Kamus Istilah Kriptografi' : 'Cryptography Glossary'}
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-300">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                {lang === 'id' ? 'Kamus Mini untuk Pemula' : 'Beginner-Friendly Glossary'}
              </h2>
              <p className="text-xs text-slate-400">
                {lang === 'id'
                  ? 'Penjelasan singkat istilah kriptografi tanpa rumus rumit.'
                  : 'Plain-language explanations with everyday analogies.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 transition hover:border-slate-500 hover:text-white"
            aria-label="Close glossary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-slate-800/80 px-5 py-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'id'
                  ? 'Cari istilah: Public Key, Hash, Shor, Taproot, HNDL...'
                  : 'Search terms: Public Key, Hash, Shor, Taproot, HNDL...'
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-2.5 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400"
            />
          </div>
        </div>

        <div className="space-y-3 overflow-y-auto p-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 transition hover:border-slate-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-cyan-200">
                  {t(item.term, lang)}
                </h3>
                <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                  {t(item.tag, lang)}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                {t(item.definition, lang)}
              </p>
              <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-950/20 px-3 py-2 text-xs leading-relaxed text-amber-200">
                <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  <strong className="font-semibold">
                    {lang === 'id' ? 'Analogi: ' : 'Analogy: '}
                  </strong>
                  {t(item.analogy, lang)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
