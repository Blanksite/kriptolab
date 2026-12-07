import { useMemo, useState } from 'react';
import { Binary, GitCompare, Sigma } from 'lucide-react';
import { t, UI_COPY } from '../i18n/translations';
import type { Lang } from '../types/kriptolab';

interface MathLabPanelProps {
  lang: Lang;
}

const MODULUS = 29;

// Deterministic PRNG for visual LWE noise reproducibility
function pseudoNoise(index: number, amplitude: number): number {
  if (amplitude === 0) return 0;
  const raw = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  const frac = raw - Math.floor(raw);
  return Math.round((frac * 2 - 1) * amplitude);
}

export function MathLabPanel({ lang }: MathLabPanelProps) {
  const [secretScalar, setSecretScalar] = useState(11);
  const [lweNoise, setLweNoise] = useState(3);
  const [bitWidth, setBitWidth] = useState(256);

  // Shor periodic subgroup points: a + b * secretScalar ≡ 0 (mod 29)
  const shorPoints = useMemo(() => {
    const pts: Array<{ a: number; b: number }> = [];
    for (let a = 0; a < MODULUS; a++) {
      for (let b = 0; b < MODULUS; b++) {
        if ((a + b * secretScalar) % MODULUS === 0) {
          pts.push({ a, b });
        }
      }
    }
    return pts;
  }, [secretScalar]);

  // LWE noisy hyperplane samples: y = (s * x + e) mod 29
  const lwePoints = useMemo(() => {
    const pts: Array<{ x: number; yNoiseless: number; yNoisy: number; err: number }> = [];
    for (let x = 0; x < MODULUS; x++) {
      const yNoiseless = (secretScalar * x) % MODULUS;
      const err = pseudoNoise(x + 1, lweNoise);
      const yNoisy = ((yNoiseless + err) % MODULUS + MODULUS) % MODULUS;
      pts.push({ x, yNoiseless, yNoisy, err });
    }
    return pts;
  }, [secretScalar, lweNoise]);

  // Shor vs Grover scaling metrics
  const scalingRows = useMemo(() => {
    // Compare symmetric AES/Hash bitWidth vs RSA modulus equivalent
    const rsaBits = bitWidth <= 128 ? 3072 : bitWidth <= 192 ? 7680 : 15360;
    const eccBits = bitWidth * 2;
    const groverExponent = Math.floor(bitWidth / 2);
    const shorEccLogOps = Math.round(Math.pow(eccBits, 3) / 1e5); // rough scaled gate proxy
    const shorRsaLogOps = Math.round(Math.pow(rsaBits, 3) / 1e8);
    return { rsaBits, eccBits, groverExponent, shorEccLogOps, shorRsaLogOps };
  }, [bitWidth]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 shadow-xl">
        <h2 className="font-display text-xl font-bold text-slate-50 sm:text-2xl">
          {t(UI_COPY.math.title, lang)}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-400">
          {t(UI_COPY.math.subtitle, lang)}
        </p>

        {/* Interactive Controls */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>
                {lang === 'id' ? 'Skalar Rahasia s / k (mod 29):' : 'Secret Scalar s / k (mod 29):'}
              </span>
              <span className="font-mono text-cyan-300">{secretScalar}</span>
            </div>
            <input
              type="range"
              min={2}
              max={27}
              value={secretScalar}
              onChange={(e) => setSecretScalar(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>
                {lang === 'id'
                  ? 'Amplitudo Galat / Noise LWE (e):'
                  : 'LWE Error / Noise Amplitude (e):'}
              </span>
              <span
                className={`font-mono font-bold ${
                  lweNoise === 0 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                ±{lweNoise} {lweNoise === 0 ? '(NOISELESS — BROKEN!)' : ''}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              value={lweNoise}
              onChange={(e) => setLweNoise(Number(e.target.value))}
              className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-emerald-400"
            />
          </div>
        </div>
      </section>

      {/* Side-by-Side Mathematical Visualizers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Shor Periodicity */}
        <section className="rounded-2xl border border-rose-500/30 bg-slate-900/75 p-5 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-rose-200 sm:text-lg">
                <Sigma className="h-4 w-4 text-rose-400" />
                <span>
                  {lang === 'id'
                    ? '1. Kurva Eliptik / RSA: Periodisitas Sempurna'
                    : '1. Elliptic Curves / RSA: Exact Periodicity'}
                </span>
              </h3>
              <p className="mt-1 font-mono text-[11px] text-slate-400">
                f(a, b) = a·G + b·(k·G) = 0 ⇔ a + b·{secretScalar} ≡ 0 (mod 29)
              </p>
            </div>
            <span className="rounded bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-300">
              SHOR TARGET
            </span>
          </div>

          <div className="flex justify-center rounded-xl border border-slate-800 bg-slate-950 p-3">
            <svg viewBox="0 0 290 290" className="h-64 w-64 sm:h-72 sm:w-72">
              {/* Subtle grid */}
              {Array.from({ length: 7 }, (_, i) => i * 50).map((pos) => (
                <g key={pos}>
                  <line x1={pos} y1={0} x2={pos} y2={290} stroke="#1e293b" strokeWidth="1" />
                  <line x1={0} y1={pos} x2={290} y2={pos} stroke="#1e293b" strokeWidth="1" />
                </g>
              ))}
              {shorPoints.map((pt) => (
                <circle
                  key={`${pt.a}-${pt.b}`}
                  cx={pt.a * 10 + 5}
                  cy={285 - pt.b * 10}
                  r={3.8}
                  className="fill-rose-400"
                />
              ))}
            </svg>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            {lang === 'id'
              ? 'Perhatikan pola garis paralel yang sangat rapi dan berulang! Dalam grup siklik ECDLP/RSA, tidak ada noise. Quantum Fourier Transform (QFT) memetakan seluruh kisi berulang ini menjadi satu puncak frekuensi dual sehingga nilai rahasia k langsung terbaca.'
              : 'Notice the crisp, repeating parallel lines! In ECDLP/RSA cyclic subgroups, there is zero noise. A Quantum Fourier Transform (QFT) creates constructive interference directly on the dual spacing and extracts k in polynomial time.'}
          </p>
        </section>

        {/* Right: Lattice LWE */}
        <section className="rounded-2xl border border-emerald-500/30 bg-slate-900/75 p-5 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-emerald-200 sm:text-lg">
                <Binary className="h-4 w-4 text-emerald-400" />
                <span>
                  {lang === 'id'
                    ? '2. Lattice LWE (ML-KEM / ML-DSA): Galat Memutus Periodisitas'
                    : '2. Lattice LWE (ML-KEM / ML-DSA): Noise Destroys Periodicity'}
                </span>
              </h3>
              <p className="mt-1 font-mono text-[11px] text-slate-400">
                b = ({secretScalar}·a + e) mod 29, |e| ≤ {lweNoise}
              </p>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                lweNoise === 0
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {lweNoise === 0 ? 'LINEAR (UNSAFE)' : 'POST-QUANTUM'}
            </span>
          </div>

          <div className="flex justify-center rounded-xl border border-slate-800 bg-slate-950 p-3">
            <svg viewBox="0 0 290 290" className="h-64 w-64 sm:h-72 sm:w-72">
              {Array.from({ length: 7 }, (_, i) => i * 50).map((pos) => (
                <g key={pos}>
                  <line x1={pos} y1={0} x2={pos} y2={290} stroke="#1e293b" strokeWidth="1" />
                  <line x1={0} y1={pos} x2={290} y2={pos} stroke="#1e293b" strokeWidth="1" />
                </g>
              ))}
              {lwePoints.map((pt) => {
                const cx = pt.x * 10 + 5;
                const cyExact = 285 - pt.yNoiseless * 10;
                const cyNoisy = 285 - pt.yNoisy * 10;
                return (
                  <g key={pt.x}>
                    {lweNoise > 0 && (
                      <>
                        <line
                          x1={cx}
                          y1={cyExact}
                          x2={cx}
                          y2={cyNoisy}
                          stroke="#334155"
                          strokeDasharray="2 2"
                          strokeWidth="1.2"
                        />
                        <circle cx={cx} cy={cyExact} r={2} className="fill-slate-600" />
                      </>
                    )}
                    <circle
                      cx={cx}
                      cy={cyNoisy}
                      r={3.8}
                      className={lweNoise === 0 ? 'fill-rose-400' : 'fill-emerald-400'}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-300">
            {lweNoise === 0
              ? lang === 'id'
                ? 'Saat e = 0, semua titik jatuh tepat pada garis lurus linear — dapat dipecahkan dalam hitungan milidetik dengan eliminasi Gauss klasik!'
                : 'When e = 0, points lie on an exact linear hyperplane — trivially solved in milliseconds by classical Gaussian elimination!'
              : lang === 'id'
                ? 'Dengan menambahkan galat kecil e (±' +
                  lweNoise +
                  '), titik-titik hijau bergeser acak dari garis asli (abu-abu). Pada 512–1024 dimensi (ML-KEM / ML-DSA), galat kecil ini merusak struktur subgrup siklik sehingga QFT Shor gagal total.'
                : 'Adding small error e (±' +
                  lweNoise +
                  ') perturbs points away from the noiseless baseline (gray). Across 512–1024 dimensions (ML-KEM / ML-DSA), this breaks cyclic periodicity so Shor’s QFT has nothing to lock onto.'}
          </p>
        </section>
      </div>

      {/* Shor vs Grover Complexity Scaling */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-slate-50">
              <GitCompare className="h-5 w-5 text-cyan-400" />
              <span>
                {lang === 'id'
                  ? 'Kalkulator Skala Kompleksitas: Shor O((log N)³) vs Grover O(2^(n/2))'
                  : 'Complexity Scaling Explorer: Shor O((log N)³) vs Grover O(2^(n/2))'}
              </span>
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              {lang === 'id'
                ? 'Mengapa menaikkan kunci AES-128 ke AES-256 menangkal kuantum, sedangkan menaikkan ECC/RSA tetap kalah?'
                : 'Why doubling AES-128 to AES-256 defeats quantum search, while scaling ECC/RSA keys fails against Shor.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {[128, 192, 256].map((bits) => (
              <button
                key={bits}
                type="button"
                onClick={() => setBitWidth(bits)}
                className={`rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition ${
                  bitWidth === bits
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {bits}-bit Target
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              AES-{bitWidth} / SHA-{bitWidth} (Grover)
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">
              ~2^{scalingRows.groverExponent} ops
            </div>
            <p className="mt-2 text-xs text-slate-300">
              {bitWidth === 256
                ? lang === 'id'
                  ? '2^128 operasi kuantum masih mustahil secara fisika & termodinamika. AES-256 & SHA-256 tetap aman!'
                  : '2^128 sequential quantum evaluations remain physically intractable. AES-256 & SHA-256 stay rock-solid!'
                : lang === 'id'
                  ? `Keamanan efektif terbelah dua menjadi ${scalingRows.groverExponent}-bit. Upgrade ke 256-bit untuk margin 128-bit penuh.`
                  : `Effective security halves to ${scalingRows.groverExponent}-bit. Standardize on 256-bit keys for full 128-bit quantum margin.`}
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
              ECC-{scalingRows.eccBits} (Shor ECDLP)
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">
              ~O({scalingRows.eccBits}³) gates
            </div>
            <p className="mt-2 text-xs text-slate-300">
              {lang === 'id'
                ? `Estimasi ~${(scalingRows.eccBits * 5).toLocaleString()}–${(scalingRows.eccBits * 9).toLocaleString()} logical qubits. Menambah ukuran kurva hanya memperbesar biaya kubik, bukan eksponensial.`
                : `Requires ~${(scalingRows.eccBits * 5).toLocaleString()}–${(scalingRows.eccBits * 9).toLocaleString()} logical qubits. Scaling curve size only raises cost cubically, not exponentially.`}
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
              RSA-{scalingRows.rsaBits} (Shor Factoring)
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">
              ~O({scalingRows.rsaBits}³) gates
            </div>
            <p className="mt-2 text-xs text-slate-300">
              {lang === 'id'
                ? `RSA-${scalingRows.rsaBits} menghasilkan tanda tangan/kunci raksasa di era klasik namun tetap jebol polinomial oleh algoritma Shor.`
                : `RSA-${scalingRows.rsaBits} incurs massive classical key overhead yet still collapses in polynomial time under Shor.`}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
