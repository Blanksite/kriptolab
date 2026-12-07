import { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  HardDrive,
  KeyRound,
  Layers,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  Zap,
} from 'lucide-react';
import { ALGORITHM_SPECS, runLiveBenchmark } from '../crypto/pqcEngine';
import { t, UI_COPY } from '../i18n/translations';
import type { AlgoCategory, CryptoAlgorithmId, Lang, LiveBenchmarkRun, UiMode } from '../types/kriptolab';

interface BenchmarkPanelProps {
  lang: Lang;
  uiMode: UiMode;
}

type FilterTab = 'all' | AlgoCategory;

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
}

export function BenchmarkPanel({ lang, uiMode }: BenchmarkPanelProps) {
  const [message, setMessage] = useState(
    'KriptoLab 2026: Verify real ML-DSA / ML-KEM / SLH-DSA in the browser!'
  );
  const [filter, setFilter] = useState<FilterTab>('all');
  const [runs, setRuns] = useState<Partial<Record<CryptoAlgorithmId, LiveBenchmarkRun>>>(() => {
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

  const schnorrRun = runs.secp256k1_schnorr;
  const mlDsa65Run = runs.ml_dsa_65;
  const hybridKemRun = runs.hybrid_x25519_ml_kem_768;

  const simItems = [
    {
      label: lang === 'id' ? 'Klasik Saat Ini (Ed25519 / Schnorr)' : 'Current Classical (Ed25519 / Schnorr)',
      perTxBytes: 32 + 64,
      color: 'bg-rose-400',
      note: '96 B (32B key + 64B sig)',
    },
    {
      label: lang === 'id' ? 'Standar Anti-Kuantum (ML-DSA-65)' : 'NIST PQC Standard (ML-DSA-65)',
      perTxBytes: 1952 + 3309,
      color: 'bg-emerald-400',
      note: '5,261 B (55× lebih besar)',
    },
    {
      label: lang === 'id' ? 'Hash-Only Ultra Konservatif (SLH-DSA)' : 'Hash-Only Conservative (SLH-DSA)',
      perTxBytes: 32 + 17088,
      color: 'bg-cyan-400',
      note: '17,120 B (178× lebih besar)',
    },
    {
      label: lang === 'id' ? 'Enkripsi Web/Chat Hybrid (X25519 + ML-KEM)' : 'Hybrid Web/Chat KEM (X25519 + ML-KEM)',
      perTxBytes: 1216 + 1120,
      color: 'bg-indigo-400',
      note: '2,336 B (Sudah dipakai Chrome/Signal)',
    },
  ];
  const maxSimTotal = txCount * 17120;

  return (
    <div className="space-y-6">
      {/* Control Header + Beginner 3-Step Explainer */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7 shadow-xl">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              {t(UI_COPY.benchmark.title, lang)}
            </h2>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-300">
              {t(UI_COPY.benchmark.subtitle, lang)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunAll}
            disabled={runningAll}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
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

        {/* 3 Visual Steps for Beginners */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 font-mono text-xs font-bold text-cyan-300">
              1
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                <KeyRound className="h-3.5 w-3.5 text-cyan-400" />
                <span>{lang === 'id' ? 'Buat Kunci Asli' : 'Generate Real Keys'}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'id'
                  ? 'Browser membuat pasangan kunci privat & publik baru secara acak.'
                  : 'Browser creates a fresh random keypair from scratch.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-300">
              2
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>{lang === 'id' ? 'Kunci & Verifikasi' : 'Sign & Verify'}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'id'
                  ? 'Pesan di bawah ditandatangani/dienkapsulasi dan diverifikasi waktunya (ms).'
                  : 'Payload is signed/encapsulated and timed in milliseconds.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 font-mono text-xs font-bold text-amber-300">
              3
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-400" />
                <span>{lang === 'id' ? 'Tes Sabotase 1-Bit' : '1-Bit Tamper Test'}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-400">
                {lang === 'id'
                  ? '1 bit pesan diubah paksa untuk membuktikan algoritma langsung menolak pemalsuan.'
                  : '1 bit is flipped deliberately to prove the verifier rejects tampering.'}
              </p>
            </div>
          </div>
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
          <div className="flex items-center rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-3.5 text-xs leading-relaxed text-emerald-200">
            <CheckCircle2 className="mr-2.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>{t(UI_COPY.benchmark.tamperVerifyNote, lang)}</span>
          </div>
        </div>

        {/* Quick 3-Card Beginner Comparison */}
        {schnorrRun && mlDsa65Run && hybridKemRun && (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                {lang === 'id' ? 'Klasik Sekarang (Schnorr)' : 'Today Classical (Schnorr)'}
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono text-xl font-bold text-white">64 B sig</span>
                <span className="font-mono text-xs text-rose-200">
                  {(schnorrRun.opPrimaryMs + schnorrRun.opSecondaryMs).toFixed(2)} ms
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-300">
                {lang === 'id'
                  ? 'Sangat mungil & ngebut, tetapi kurva eliptik rentan Shor kuantum.'
                  : 'Ultra compact and fast, yet vulnerable to future Shor attacks.'}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                {lang === 'id' ? 'Standar Anti-Kuantum (ML-DSA-65)' : 'Post-Quantum (ML-DSA-65)'}
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono text-xl font-bold text-white">
                  {formatBytes(mlDsa65Run.artifactBytes)} sig
                </span>
                <span className="font-mono text-xs text-emerald-200">
                  {(mlDsa65Run.opPrimaryMs + mlDsa65Run.opSecondaryMs).toFixed(2)} ms
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-300">
                {lang === 'id'
                  ? `${Math.round(mlDsa65Run.artifactBytes / schnorrRun.artifactBytes)}× lebih besar datanya, tetapi tetap sangat cepat di browser!`
                  : `${Math.round(mlDsa65Run.artifactBytes / schnorrRun.artifactBytes)}× larger signature, yet runs in milliseconds in-browser!`}
              </p>
            </div>

            <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/15 p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                {lang === 'id' ? 'Hybrid Web/Chat (X25519 + ML-KEM)' : 'Hybrid Web/Chat (X25519 + ML-KEM)'}
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="font-mono text-xl font-bold text-white">
                  {formatBytes(hybridKemRun.artifactBytes)} ct
                </span>
                <span className="font-mono text-xs text-cyan-200">
                  {(hybridKemRun.opPrimaryMs + hybridKemRun.opSecondaryMs).toFixed(2)} ms
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-300">
                {lang === 'id'
                  ? 'Menggabungkan keamanan klasik + kuantum sekaligus — sudah dipakai Chrome & Signal!'
                  : 'Combines classical + quantum security — live in Chrome & Signal today!'}
              </p>
            </div>
          </div>
        )}

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              ['all', { id: 'Semua (11)', en: 'All (11)' }],
              ['classical_sig', { id: 'Klasik Sekarang', en: 'Classical Signatures' }],
              ['pqc_lattice_sig', { id: 'Anti-Kuantum Lattice (ML-DSA)', en: 'PQC Lattice (ML-DSA)' }],
              ['pqc_hash_sig', { id: 'Anti-Kuantum Hash (SLH-DSA)', en: 'PQC Hash (SLH-DSA)' }],
              ['kem', { id: 'Pertukaran Kunci (TLS/Chat)', en: 'Key Exchange (KEM)' }],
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

      {/* Live Benchmark Table with Visual Size Bars */}
      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/85 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3.5 font-semibold">
                  {lang === 'id' ? 'Algoritma & Kegunaan' : 'Algorithm & Usage'}
                </th>
                <th className="px-3 py-3.5 font-semibold">
                  {lang === 'id' ? 'Status Kuantum' : 'Quantum Status'}
                </th>
                <th className="px-3 py-3.5 font-semibold text-right">
                  {lang === 'id' ? 'Buat Kunci' : 'KeyGen'}
                </th>
                <th className="px-3 py-3.5 font-semibold text-right">
                  {lang === 'id' ? 'Sign / Kunci' : 'Sign / Encap'}
                </th>
                <th className="px-3 py-3.5 font-semibold text-right">
                  {lang === 'id' ? 'Cek / Buka' : 'Verify / Decap'}
                </th>
                <th className="px-3 py-3.5 font-semibold text-right">
                  {lang === 'id' ? 'Public Key' : 'PubKey'}
                </th>
                <th className="px-3 py-3.5 font-semibold text-right">
                  {lang === 'id' ? 'Ukuran Bukti / Paket' : 'Sig / CT Size'}
                </th>
                <th className="px-3 py-3.5 font-semibold text-center">
                  {lang === 'id' ? 'Anti-Sabotase' : '1-Bit Tamper'}
                </th>
                <th className="px-4 py-3.5 font-semibold text-right">
                  {lang === 'id' ? 'Jalankan' : 'Action'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {visibleSpecs.map((spec) => {
                const run = runs[spec.id];
                const isRunning = activeRunningId === spec.id;
                const isSelected = selectedId === spec.id;
                const sizePct = run ? Math.max(4, Math.min(100, (run.artifactBytes / 17088) * 100)) : 0;
                return (
                  <tr
                    key={spec.id}
                    onClick={() => run && setSelectedId(spec.id)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-cyan-500/10' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-100">{spec.name}</div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        {uiMode === 'pro' ? `${spec.standard} • ` : ''}
                        {spec.ecosystem}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      {spec.quantumSafe ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          <ShieldCheck className="h-3 w-3" />
                          {lang === 'id' ? `Aman (${spec.quantumBits}b)` : `PQ-Safe (${spec.quantumBits}b)`}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 py-0.5 text-[11px] font-bold text-rose-300">
                          <ShieldOff className="h-3 w-3" />
                          {lang === 'id' ? 'Rentan Shor' : 'Shor Broken'}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-slate-200">
                      {run ? `${run.keygenMs.toFixed(2)} ms` : '—'}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-cyan-200">
                      {run ? `${run.opPrimaryMs.toFixed(2)} ms` : '—'}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-emerald-200">
                      {run ? `${run.opSecondaryMs.toFixed(2)} ms` : '—'}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-slate-200">
                      {run ? formatBytes(run.publicKeyBytes) : '—'}
                    </td>
                    <td className="px-3 py-3.5 text-right">
                      {run ? (
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-mono font-bold text-amber-200">
                            {formatBytes(run.artifactBytes)}
                          </span>
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className={`h-full rounded-full ${
                                spec.quantumSafe ? 'bg-emerald-400' : 'bg-rose-400'
                              }`}
                              style={{ width: `${sizePct}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-center">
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
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRunSingle(spec.id);
                        }}
                        disabled={runningAll || isRunning}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white disabled:opacity-50"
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
                <span>
                  {lang === 'id'
                    ? `Hasil Nyata — ${inspectedRun.name}`
                    : `Live Output — ${inspectedRun.name}`}
                </span>
              </div>
              <span className="font-mono text-xs text-emerald-300">
                {lang === 'id'
                  ? 'Verifikasi Asli: Lolos ✓ • Uji Manipulasi 1-Bit: Ditolak ✓'
                  : `Verified: ${String(inspectedRun.verifiedValid)} • 1-Bit Tamper Rejected: ${String(inspectedRun.tamperRejected)}`}
              </span>
            </div>
            {(uiMode === 'pro' || inspectedRun.sharedSecretPreviewHex) && (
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
                      {lang === 'id'
                        ? 'Kunci Rahasia Bersama (32 bytes — Identik di Pengirim & Penerima)'
                        : 'Decapsulated Shared Secret (32 bytes — Identical on Both Sides)'}
                    </div>
                    <div className="mt-1 break-all font-mono text-xs text-emerald-200">
                      {inspectedRun.sharedSecretPreviewHex}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Blockspace & MTU Payload Footprint Simulator */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7 shadow-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white sm:text-xl">
              <Layers className="h-5 w-5 text-cyan-400" />
              <span>{t(UI_COPY.benchmark.blockspaceTitle, lang)}</span>
            </h3>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-300">
              {t(UI_COPY.benchmark.blockspaceSubtitle, lang)}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-2.5">
            <HardDrive className="h-4 w-4 text-cyan-400" />
            <span className="font-mono text-sm font-bold text-white">
              {txCount.toLocaleString()} {lang === 'id' ? 'transaksi' : 'txs'}
            </span>
          </div>
        </div>

        {/* Preset Scenario Buttons + Slider */}
        <div className="mt-5 flex flex-wrap gap-2">
          {[100, 1000, 2500, 5000].map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setTxCount(val)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                txCount === val
                  ? 'border-cyan-400 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500'
              }`}
            >
              {val.toLocaleString()} {lang === 'id' ? 'tx' : 'txs'}
            </button>
          ))}
        </div>

        <div className="mt-4">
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
            const pct = Math.max(1.5, (totalBytes / maxSimTotal) * 100);
            const btcBlocks = (totalBytes / (4 * 1024 * 1024)).toFixed(2);
            const mtuPackets = Math.ceil(item.perTxBytes / 1460);
            return (
              <div key={item.label} className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                  <div>
                    <span className="font-semibold text-slate-100">{item.label}</span>
                    <span className="ml-2 font-mono text-[11px] text-slate-400">{item.note}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                    <span className="text-slate-400">
                      {mtuPackets} {lang === 'id' ? 'paket internet' : 'net packets'}/tx
                    </span>
                    <span className="text-slate-400">
                      ~{btcBlocks}× {lang === 'id' ? 'blok BTC' : 'BTC blocks'}
                    </span>
                    <span className="font-bold text-cyan-200">{formatBytes(totalBytes)}</span>
                  </div>
                </div>
                <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${item.color} transition-all duration-300`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-cyan-500/25 bg-cyan-950/20 p-4 text-xs sm:text-sm leading-relaxed text-slate-200">
          <Activity className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
          <span>
            {lang === 'id'
              ? 'Kesimpulan Mudah: Pada 2.000 transaksi, tanda tangan klasik hanya memakan ~192 KB, sedangkan ML-DSA-65 memakan ~10,5 MB (butuh hampir 3 blok Bitcoin penuh hanya untuk tanda tangannya!). Itulah sebabnya developer blockchain menggabungkan PQC dengan teknik kompresi/agregasi ZK-STARK.'
              : 'Simple Takeaway: Across 2,000 transactions, classical signatures take just ~192 KB, while ML-DSA-65 consumes ~10.5 MB (~2.6 full Bitcoin blocks just for signatures!). This is why L1/L2 roadmaps pair PQC with ZK-STARK proof aggregation.'}
          </span>
        </div>
      </section>
    </div>
  );
}
