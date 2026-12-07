import { useMemo, useState } from 'react';
import {
  Clock,
  Filter,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import { PROTOCOL_MATRIX } from '../data/protocolMatrix';
import { t, UI_COPY } from '../i18n/translations';
import type { Lang, MatrixCategory, RiskLevel } from '../types/kriptolab';

interface ProtocolMatrixPanelProps {
  lang: Lang;
}

function StatusBadge({ status, lang }: { status: RiskLevel; lang: Lang }) {
  if (status === 'quantum_safe') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
        <ShieldCheck className="h-3.5 w-3.5" />
        {lang === 'id' ? 'Tahan Kuantum' : 'Quantum-Safe'}
      </span>
    );
  }
  if (status === 'conditional') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
        <ShieldQuestion className="h-3.5 w-3.5" />
        {lang === 'id' ? 'Kondisional / Hash-Shielded' : 'Conditional / Hash-Shielded'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
      <ShieldAlert className="h-3.5 w-3.5" />
      {lang === 'id' ? 'Rentan Shor / Pairing' : 'Shor / Pairing Vulnerable'}
    </span>
  );
}

function HndlBadge({
  urgency,
  lang,
}: {
  urgency: 'critical_now' | 'moderate' | 'low_none';
  lang: Lang;
}) {
  if (urgency === 'critical_now') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-rose-300">
        <Clock className="h-3 w-3" />
        {lang === 'id' ? 'HNDL: DARURAT HARI INI' : 'HNDL: URGENT TODAY'}
      </span>
    );
  }
  if (urgency === 'moderate') {
    return (
      <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-300">
        {lang === 'id' ? 'CRQC: MIGRASI TERENCANA' : 'CRQC: PLANNED MIGRATION'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
      {lang === 'id' ? 'AMAN JANGKA PANJANG' : 'LONG-TERM SAFE'}
    </span>
  );
}

export function ProtocolMatrixPanel({ lang }: ProtocolMatrixPanelProps) {
  const [category, setCategory] = useState<MatrixCategory>('all');
  const [query, setQuery] = useState('');

  const entries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROTOCOL_MATRIX.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.primitive.toLowerCase().includes(q) ||
        item.mathAssumption.toLowerCase().includes(q) ||
        t(item.summary, lang).toLowerCase().includes(q)
      );
    });
  }, [category, query, lang]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 shadow-xl">
        <h2 className="font-display text-xl font-bold text-slate-50 sm:text-2xl">
          {t(UI_COPY.matrix.title, lang)}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-400">
          {t(UI_COPY.matrix.subtitle, lang)}
        </p>

        {/* Controls */}
        <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="mr-1 h-4 w-4 text-slate-500" />
            {(
              ['all', 'l1_chain', 'zk_proof', 'web2_infra', 'symmetric_hash'] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  category === cat
                    ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {t(UI_COPY.matrix.filters[cat], lang)}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'id' ? 'Cari SNARK, STARK, Taproot, TLS...' : 'Search SNARK, STARK, Taproot, TLS...'
              }
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400"
            />
          </div>
        </div>
      </section>

      {/* Matrix Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {entries.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg transition hover:border-slate-700"
          >
            <div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="font-display text-base font-bold text-white sm:text-lg">
                  {item.name}
                </h3>
                <StatusBadge status={item.quantumStatus} lang={lang} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-2">
                <HndlBadge urgency={item.hndlUrgency} lang={lang} />
                <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  {item.classicalSecurity}
                </span>
              </div>

              <div className="mt-3 space-y-1 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 font-mono text-[11px]">
                <div className="text-slate-400">
                  Primitive: <span className="text-cyan-200">{item.primitive}</span>
                </div>
                <div className="text-slate-400">
                  Assumption: <span className="text-slate-200">{item.mathAssumption}</span>
                </div>
                <div className="text-slate-400">
                  Footprint: <span className="text-amber-200">{item.signatureOrProofSize}</span>
                </div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                {t(item.summary, lang)}
              </p>
            </div>

            <div className="mt-4 rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-3 text-xs text-emerald-200">
              <strong className="uppercase tracking-wider text-emerald-300">
                {lang === 'id' ? 'Jalur Upgrade: ' : 'Upgrade Path: '}
              </strong>
              <span>{t(item.upgradePath, lang)}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
