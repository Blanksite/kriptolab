import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  HardDrive,
  Layers,
  Play,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Zap,
} from 'lucide-react';
import { ALGORITHM_SPECS, runLiveBenchmark } from '../crypto/pqcEngine';
import { t, UI_COPY } from '../i18n/translations';
import type { AlgoCategory, CryptoAlgorithmId, Lang, LiveBenchmarkRun } from '../types/kriptolab';

interface BenchmarkPanelProps {
  lang: Lang;
}

type FilterTab = 'all' | AlgoCategory;

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
}

export function BenchmarkPanel({ lang }: BenchmarkPanelProps) {
  const [message, setMessage] = useState(
    'KriptoLab 2026: Verify real ML-DSA / ML-KEM / SLH-DSA in the browser!'
  );
  const [filter, setFilter] = useState<FilterTab>('all');
  const [runs, setRuns] = useState<Partial<Record<CryptoAlgorithmId, LiveBenchmarkRun>>>(() => {
    // Seed initial live runs for fast showcase algorithms on first load
    const initial: Partial<Record<CryptoAlgorithmId, LiveBenchmarkRun>> = {};
    const fastDefaults: CryptoAlgorithmId[] = [
      'secp256k1_schnorr',
      'ed25519',
      'ml_dsa_65',
      'x25519',
      'hybrid_x25519_ml_kem_768',
    ];
    for (const id of fastDefaults) {
      initial[id] = runLiveBenchmark(
        id,
        'KriptoLab 2026: Verify real ML-DSA / ML-KEM / SLH-DSA in the browser!'
      );
    }
    return initial;
  });
  const [runningAll, setRunningAll] = useState(false);
  const [activeRunningId, setActiveRunningId] = useState<CryptoAlgorithmId | null>(null);
  const [selectedId, setSelectedId] = useState<CryptoAlgorithmId>('ml_dsa_65');
  const [txCount, setTxCount] = useState<number>(1000);

  function handleRunSingle(id: CryptoAlgorithmId) {
    setActiveRunningId(id);
    // Yield 1 animation frame so UI reflects running indicator even on fast ops
    requestAnimationFrame(() => {
      const result = runLiveBenchmark(id, message);
      setRuns((prev) => ({ ...prev, [id]: result }));
      setSelectedId(id);
      setActiveRunningId(null);
    });
  }

  async function handleRunAll() {
    setRunningAll(true);
    for (const spec of ALGORITHM_SPECS) {
      setActiveRunningId(spec.id);
      await new Promise((resolve) => setTimeout(resolve, 16));
      const result = runLiveBenchmark(spec.id, message);
      setRuns((prev) => ({ ...prev, [spec.id]: result }));
    }
    setActiveRunningId(null);
    setRunningAll(false);
  }

  const visibleSpecs = ALGORITHM_SPECS.filter((s) => filter === 'all' || s.category === filter);
  const inspectedRun = runs[selectedId];

  // Footprint simulator calculations (comparing classical 64B vs ML-DSA-65 vs SLH-DSA-128f vs Hybrid KEM)
  const simItems = [
    {
      label: 'Ed25519 / BIP-340 Schnorr (Classical)',
      perTxBytes: 32 + 64, // pubkey + sig
      color: 'bg-rose-400',
      note: '96 B (32B pk + 64B sig)',
    },
    {
      label: 'ML-DSA-65 (NIST FIPS 204)',
      perTxBytes: 1952 + 3309, // pubkey + sig
      color: 'bg-emerald-400',
      note: '5,261 B (1,952B pk + 3,309B sig)',
    },
    {
      label: 'SLH-DSA-128f (NIST FIPS 205)',
      perTxBytes: 32 + 17088, // pubkey + sig
      color: 'bg-cyan-400',
      note: '17,120 B (32B pk + 17,088B sig)',
    },
    {
      label: 'TLS Hybrid X25519 + ML-KEM-768',
      perTxBytes: 1216 + 1120, // pk + ct
      color: 'bg-indigo-400',
      note: '2,336 B (1,216B share + 1,120B ct)',
    },
  ];
  const maxSimTotal = txCount * 17120;

  return (
    <div className="space-y-6">
      {/* Control Header */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-50 sm:text-2xl">
              {t(UI_COPY.benchmark.title, lang)}
            </h2>
            <p className="mt-1 max-w-3xl text-sm text-slate-400">
              {t(UI_COPY.benchmark.subtitle, lang)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAll}
            disabled={runningAll}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {runningAll ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : (
              <Zap className="h-4 w-4" />
            )}
            <span>
              {runningAll
                ? t(UI_COPY.benchmark.runningBtn, lang)
                : t(UI_COPY.benchmark.runAllBtn, lang)}
            </span>
          </button>
        </div>

        {/* Message Input */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t(UI_COPY.benchmark.messageLabel, lang)}
            </label>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-cyan-100 outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
            />
          </div>
          <div className="flex items-center rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3 text-xs text-emerald-200">
            <CheckCircle2 className="mr-2.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{t(UI_COPY.benchmark.tamperVerifyNote, lang)}</span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {(
            [
              ['all', { id: 'Semua (11)', en: 'All (11)' }],
              ['classical_sig', { id: 'Signature Klasik', en: 'Classical Signatures' }],
              ['pqc_lattice_sig', { id: 'PQC Lattice (FIPS 204)', en: 'PQC Lattice (FIPS 204)' }],
              ['pqc_hash_sig', { id: 'PQC Hash (FIPS 205)', en: 'PQC Hash (FIPS 205)' }],
              ['kem', { id: 'Key Exchange / KEM', en: 'Key Exchange / KEM' }],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              {t(label, lang)}
            </button>
          ))}
        </div>
      </section>

      {/* Live Benchmark Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3 font-semibold">Algorithm / Standard</th>
                <th className="px-3 py-3 font-semibold">PQ Status</th>
                <th className="px-3 py-3 font-semibold text-right">KeyGen</th>
                <th className="px-3 py-3 font-semibold text-right">Sign / Encap</th>
                <th className="px-3 py-3 font-semibold text-right">Verify / Decap</th>
                <th className="px-3 py-3 font-semibold text-right">PubKey</th>
                <th className="px-3 py-3 font-semibold text-right">Sig / CT</th>
                <th className="px-3 py-3 font-semibold text-center">1-Bit Tamper</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {visibleSpecs.map((spec) => {
                const run = runs[spec.id];
                const isRunning = activeRunningId === spec.id;
                const isSelected = selectedId === spec.id;
                return (
                  <tr
                    key={spec.id}
                    onClick={() => run && setSelectedId(spec.id)}
                    className={`cursor-pointer transition ${
                      isSelected
                        ? 'bg-cyan-500/10'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-100">{spec.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {spec.standard} • {spec.ecosystem}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      {spec.quantumSafe ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          PQ-Safe ({spec.quantumBits}b)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                          <ShieldOff className="h-3 w-3" />
                          Shor Broken
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-200">
                      {run ? `${run.keygenMs.toFixed(2)} ms` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-cyan-200">
                      {run ? `${run.opPrimaryMs.toFixed(2)} ms` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-emerald-200">
                      {run ? `${run.opSecondaryMs.toFixed(2)} ms` : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-slate-200">
                      {run ? formatBytes(run.publicKeyBytes) : '—'}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-amber-200">
                      {run ? formatBytes(run.artifactBytes) : '—'}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {run ? (
                        run.verifiedValid && run.tamperRejected ? (
                          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
                            PASS ✓
                          </span>
                        ) : (
                          <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-300">
                            FAIL
                          </span>
                        )
                      ) : (
                        <span className="text-xs text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRunSingle(spec.id);
                        }}
                        disabled={runningAll || isRunning}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white disabled:opacity-50"
                      >
                        {isRunning ? (
                          <RefreshCw className="h-3 w-3 animate-spin" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        <span>{t(UI_COPY.benchmark.runSingleBtn, lang)}</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Live Byte Output Inspector */}
        {inspectedRun && (
          <div className="border-t border-slate-800 bg-slate-950/75 p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Cpu className="h-4 w-4" />
                <span>Live Cryptographic Output — {inspectedRun.name}</span>
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                Verified: {String(inspectedRun.verifiedValid)} • 1-Bit Tamper Rejected:{' '}
                {String(inspectedRun.tamperRejected)}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <div className="text-[11px] text-slate-400">
                  Public Key ({inspectedRun.publicKeyBytes} bytes)
                </div>
                <div className="mt-1 break-all font-mono text-xs text-cyan-200">
                  {inspectedRun.publicKeyPreviewHex}
                </div>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                <div className="text-[11px] text-slate-400">
                  {inspectedRun.kind === 'signature' ? 'Signature' : 'Ciphertext'} (
                  {inspectedRun.artifactBytes} bytes)
                </div>
                <div className="mt-1 break-all font-mono text-xs text-amber-200">
                  {inspectedRun.artifactPreviewHex}
                </div>
              </div>
              {inspectedRun.sharedSecretPreviewHex && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3 md:col-span-2">
                  <div className="text-[11px] text-emerald-300">
                    Decapsulated Shared Secret (32 bytes — Equal on Both Sides)
                  </div>
                  <div className="mt-1 break-all font-mono text-xs text-emerald-200">
                    {inspectedRun.sharedSecretPreviewHex}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Blockspace & MTU Payload Footprint Simulator */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-50 sm:text-xl">
              <Layers className="h-5 w-5 text-cyan-400" />
              <span>{t(UI_COPY.benchmark.blockspaceTitle, lang)}</span>
            </h3>
            <p className="mt-1 max-w-3xl text-sm text-slate-400">
              {t(UI_COPY.benchmark.blockspaceSubtitle, lang)}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2">
            <HardDrive className="h-4 w-4 text-cyan-400" />
            <span className="font-mono text-sm font-bold text-white">
              {txCount.toLocaleString()} tx / handshakes
            </span>
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span>{t(UI_COPY.benchmark.txSliderLabel, lang)}</span>
            <span className="font-mono text-cyan-300">1 — 5,000</span>
          </div>
          <input
            type="range"
            min={1}
            max={5000}
            step={10}
            value={txCount}
            onChange={(e) => setTxCount(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
          />
        </div>

        <div className="mt-5 space-y-3">
          {simItems.map((item) => {
            const totalBytes = item.perTxBytes * txCount;
            const pct = Math.max(1.2, (totalBytes / maxSimTotal) * 100);
            const btcBlocks = (totalBytes / (4 * 1024 * 1024)).toFixed(2);
            const mtuPackets = Math.ceil(item.perTxBytes / 1460);
            return (
              <div key={item.label} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <div>
                    <span className="font-semibold text-slate-100">{item.label}</span>
                    <span className="ml-2 font-mono text-[11px] text-slate-400">{item.note}</span>
                  </div>
                  <div className="flex items-center gap-3 font-mono text-xs">
                    <span className="text-slate-400">
                      {mtuPackets} TCP/UDP MTU{mtuPackets > 1 ? 's' : ''}/handshake
                    </span>
                    <span className="text-slate-400">~{btcBlocks}× 4MB blocks</span>
                    <span className="font-bold text-cyan-200">{formatBytes(totalBytes)}</span>
                  </div>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-300`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-cyan-500/20 bg-cyan-950/20 p-3.5 text-xs text-slate-300">
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <span>
            {lang === 'id'
              ? 'Insight Engineering: Pada 2.000 transaksi, Ed25519/Schnorr hanya memakan ~192 KB, sedangkan ML-DSA-65 memakan ~10.5 MB dan SLH-DSA-128f ~34.2 MB! Itulah sebabnya rollup & riset L1 mengandalkan agregasi bukti STARK/Lattice (memverifikasi ribuan tanda tangan di luar rantai menjadi satu bukti kecil).'
              : 'Engineering Takeaway: Across 2,000 transactions, Ed25519/Schnorr consumes just ~192 KB, whereas ML-DSA-65 requires ~10.5 MB and SLH-DSA-128f ~34.2 MB! This is why L1/L2 roadmaps pair PQC keys with STARK recursion or signature aggregation.'}
          </span>
        </div>
      </section>
    </div>
  );
}
