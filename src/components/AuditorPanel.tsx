import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Loader2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Sparkles,
} from 'lucide-react';
import { auditCryptoArtifact } from '../crypto/auditor';
import { lookupLiveExposure } from '../crypto/liveLookup';
import { AUDITOR_PRESETS } from '../data/presets';
import { t, UI_COPY } from '../i18n/translations';
import type { Lang, LiveChainLookup, RiskLevel } from '../types/kriptolab';

interface AuditorPanelProps {
  lang: Lang;
}

function getRiskStyles(risk: RiskLevel) {
  switch (risk) {
    case 'quantum_safe':
      return {
        border: 'border-emerald-500/40',
        bg: 'bg-emerald-500/10',
        text: 'text-emerald-300',
        Icon: ShieldCheck,
      };
    case 'conditional':
      return {
        border: 'border-amber-500/40',
        bg: 'bg-amber-500/10',
        text: 'text-amber-300',
        Icon: ShieldQuestion,
      };
    case 'quantum_exposed':
      return {
        border: 'border-rose-500/40',
        bg: 'bg-rose-500/10',
        text: 'text-rose-300',
        Icon: ShieldAlert,
      };
  }
}

export function AuditorPanel({ lang }: AuditorPanelProps) {
  const [input, setInput] = useState<string>(AUDITOR_PRESETS[0].value);
  const [copied, setCopied] = useState(false);
  const [liveState, setLiveState] = useState<LiveChainLookup>({ status: 'idle', source: '' });

  const audit = useMemo(() => auditCryptoArtifact(input), [input]);
  const riskStyle = getRiskStyles(audit.riskLevel);
  const RiskIcon = riskStyle.Icon;

  useEffect(() => {
    setLiveState({ status: 'idle', source: '' });
  }, [input]);

  async function handleLiveLookup() {
    if (!audit.supportsLiveLookup || !audit.liveLookupTarget) return;
    setLiveState({ status: 'loading', source: '' });
    try {
      const isTaproot = audit.formatName.includes('Taproot');
      const res = await lookupLiveExposure(audit.liveLookupTarget, isTaproot);
      setLiveState(res);
    } catch (err) {
      setLiveState({
        status: 'error',
        source: '',
        errorMessage: err instanceof Error ? err.message : 'Network error',
      });
    }
  }

  async function handleCopySummary() {
    const summaryLines = [
      `[KriptoLab Audit] ${audit.formatName}`,
      `Status: ${t(audit.riskBadge, lang)}`,
      `Primitive: ${audit.primitive}`,
      `Math: ${audit.mathProblem}`,
      `Security: ${audit.classicalBits}-bit classical / ${audit.quantumBits}-bit post-quantum`,
      `Pubkey At-Rest: ${audit.pubkeyExposedAtRest ? 'Exposed' : 'Hash-Shielded'}`,
      `Notes: ${t(audit.explanation, lang)}`,
    ];
    try {
      await navigator.clipboard.writeText(summaryLines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  }

  return (
    <div className="space-y-6">
      {/* Header + Input Card */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 shadow-xl backdrop-blur">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-50 sm:text-2xl">
              {t(UI_COPY.auditor.title, lang)}
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-400">
              {t(UI_COPY.auditor.subtitle, lang)}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
            <Lock className="h-3.5 w-3.5" />
            <span>Client-Side Only</span>
          </div>
        </div>

        {/* Presets */}
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
            <span>{t(UI_COPY.auditor.presetsLabel, lang)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {AUDITOR_PRESETS.map((preset) => {
              const active = input.trim() === preset.value.trim();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setInput(preset.value)}
                  className={`group flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200 shadow-sm shadow-cyan-500/10'
                      : 'border-slate-700/80 bg-slate-950/60 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <span>{preset.label}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 group-hover:text-slate-300">
                    {t(preset.tag, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Textarea */}
        <div className="mt-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={3}
            spellCheck={false}
            placeholder={t(UI_COPY.auditor.inputPlaceholder, lang)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/90 p-3.5 font-mono text-xs sm:text-sm text-cyan-100 placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>

        <p className="mt-2.5 flex items-start gap-2 text-xs text-slate-400">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{t(UI_COPY.auditor.securityNotice, lang)}</span>
        </p>
      </section>

      {/* Diagnostic Verdict Card */}
      <section className={`rounded-2xl border ${riskStyle.border} bg-slate-900/80 p-5 sm:p-6 shadow-xl`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className={`inline-flex items-center gap-2 rounded-full border ${riskStyle.border} ${riskStyle.bg} px-3 py-1 text-xs font-bold tracking-wide ${riskStyle.text}`}>
              <RiskIcon className="h-4 w-4" />
              <span>{t(audit.riskBadge, lang)}</span>
            </div>
            <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
              {audit.formatName}
            </h3>
            <p className="font-mono text-xs text-cyan-300/90">
              {audit.primitive} <span className="text-slate-500">•</span> {audit.mathProblem}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t(UI_COPY.auditor.copied, lang) : t(UI_COPY.auditor.copySummary, lang)}</span>
            </button>

            {audit.supportsLiveLookup && audit.liveLookupTarget && (
              <button
                type="button"
                onClick={handleLiveLookup}
                disabled={liveState.status === 'loading'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-60"
              >
                {liveState.status === 'loading' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Globe className="h-3.5 w-3.5" />
                )}
                <span>{t(UI_COPY.auditor.liveLookupBtn, lang)}</span>
              </button>
            )}
          </div>
        </div>

        {/* 4 Metric Pills */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {t(UI_COPY.auditor.classicalBits, lang)}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-100">
              {audit.classicalBits}-bit
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {t(UI_COPY.auditor.quantumBits, lang)}
            </div>
            <div
              className={`mt-1 font-mono text-2xl font-bold ${
                audit.quantumBits >= 128
                  ? 'text-emerald-400'
                  : audit.quantumBits > 0
                    ? 'text-amber-300'
                    : 'text-rose-400'
              }`}
            >
              {audit.quantumBits}-bit
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {t(UI_COPY.auditor.atRestExposure, lang)}
            </div>
            <div
              className={`mt-1.5 text-sm font-bold ${
                audit.pubkeyExposedAtRest ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {audit.pubkeyExposedAtRest
                ? t(UI_COPY.auditor.yesExposed, lang)
                : t(UI_COPY.auditor.noHashed, lang)}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              {t(UI_COPY.auditor.checksumLabel, lang)}
            </div>
            <div className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-slate-200">
              {audit.checksumStatus.valid ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              )}
              <span>{t(audit.checksumStatus.detail, lang)}</span>
            </div>
          </div>
        </div>

        {/* Optional Live Lookup Result */}
        {audit.supportsLiveLookup && (
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            {liveState.status === 'idle' && (
              <p className="text-xs text-slate-400">{t(UI_COPY.auditor.liveLookupHint, lang)}</p>
            )}
            {liveState.status === 'loading' && (
              <div className="flex items-center gap-2 text-xs text-cyan-300">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Querying public read-only blockchain node...</span>
              </div>
            )}
            {liveState.status === 'error' && (
              <p className="text-xs text-rose-300">
                Lookup failed: {liveState.errorMessage}
              </p>
            )}
            {liveState.status === 'success' && liveState.summary && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      liveState.pubkeyExposedOnChain
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {liveState.source}
                  </span>
                  {liveState.metrics && (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {liveState.metrics.map((m, idx) => (
                        <span key={idx} className="text-slate-400">
                          {t(m.label, lang)}:{' '}
                          <strong className="font-mono text-slate-100">{m.value}</strong>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-sm text-slate-200">{t(liveState.summary, lang)}</p>
              </div>
            )}
          </div>
        )}

        {/* Technical Explanation */}
        <div className="mt-4 rounded-xl border border-slate-800/90 bg-slate-950/50 p-4 text-sm leading-relaxed text-slate-300">
          {t(audit.explanation, lang)}
        </div>

        {/* Threat Vectors & Mitigations */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-rose-500/20 bg-rose-950/15 p-4">
            <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
              <ShieldAlert className="h-4 w-4" />
              <span>{t(UI_COPY.auditor.vectorsTitle, lang)}</span>
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              {audit.attackVectors.map((vec, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                  <span>{t(vec, lang)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/15 p-4">
            <h4 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>{t(UI_COPY.auditor.mitigationTitle, lang)}</span>
            </h4>
            <ul className="space-y-2 text-sm text-slate-300">
              {audit.mitigations.map((mit, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{t(mit, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Binary Decode Inspector */}
        {audit.details.length > 0 && (
          <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/80 p-4">
            <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              {t(UI_COPY.auditor.detailsTitle, lang)}
            </h4>
            <div className="divide-y divide-slate-800/80">
              {audit.details.map((row, i) => (
                <div
                  key={i}
                  className="flex flex-col gap-1 py-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <span className="shrink-0 text-xs font-medium text-slate-400">
                    {t(row.label, lang)}
                  </span>
                  <span
                    className={`break-all text-xs text-slate-200 ${
                      row.mono ? 'font-mono text-cyan-200' : ''
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
