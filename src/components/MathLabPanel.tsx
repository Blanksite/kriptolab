import { useMemo, useState } from 'react';
import { Binary, GitCompare, Sigma, Sparkles } from 'lucide-react';
import { t, UI_COPY } from '../i18n/translations';
import type { Lang, UiMode } from '../types/kriptolab';

interface MathLabPanelProps {
  lang: Lang;
  uiMode: UiMode;
}

const MODULUS = 29;

function pseudoNoise(index: number, amplitude: number): number {
  if (amplitude === 0) return 0;
  const raw = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  const frac = raw - Math.floor(raw);
  return Math.round((frac * 2 - 1) * amplitude);
}

export function MathLabPanel({ lang, uiMode }: MathLabPanelProps) {
  const [secretScalar, setSecretScalar] = useState(11);
  const [lweNoise, setLweNoise] = useState(3);
  const [bitWidth, setBitWidth] = useState(256);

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

  const scalingRows = useMemo(() => {
    const rsaBits = bitWidth <= 128 ? 3072 : bitWidth <= 192 ? 7680 : 15360;
    const eccBits = bitWidth * 2;
    const groverExponent = Math.floor(bitWidth / 2);
    return { rsaBits, eccBits, groverExponent };
  }, [bitWidth]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7 shadow-xl">
        <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
          {t(UI_COPY.math.title, lang)}
        </h2>
        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-300">
          {t(UI_COPY.math.subtitle, lang)}
        </p>

        {/* Guided Experiments for Beginners */}
        <div className="mt-5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Eksperimen Cepat 1-Klik:' : 'Quick 1-Click Experiments:'}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setSecretScalar(11);
                setLweNoise(4);
              }}
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
            >
              {lang === 'id'
                ? '1. Mode Anti-Kuantum (Noise ±4)'
                : '1. Quantum-Safe Mode (Noise ±4)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSecretScalar(7);
                setLweNoise(0);
              }}
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
            >
              {lang === 'id'
                ? '2. Tes Hapus Noise (e = 0 → Jebol!)'
                : '2. Remove Noise (e = 0 → Broken!)'}
            </button>
            <button
              type="button"
              onClick={() => {
                setBitWidth(256);
              }}
              className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
            >
              {lang === 'id'
                ? '3. Cek Mitos AES-256 di Bawah'
                : '3. Check AES-256 Myth Below'}
            </button>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
              <span>
                {lang === 'id'
                  ? 'Angka Rahasia (Private Key Mini):'
                  : 'Secret Number (Mini Private Key):'}
              </span>
              <span className="font-mono text-cyan-300">{secretScalar}</span>
            </div>
            <input
              type="range"
              min={2}
              max={27}
              value={secretScalar}
              onChange={(e) => setSecretScalar(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-cyan-400"
            />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-200">
              <span>
                {lang === 'id'
                  ? 'Takaran Noise Acak Pelindung Lattice (e):'
                  : 'Random LWE Protective Noise (e):'}
              </span>
              <span
                className={`font-mono font-bold ${
                  lweNoise === 0 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                ±{lweNoise} {lweNoise === 0 ? '(TIDAK AMAN)' : ''}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={6}
              value={lweNoise}
              onChange={(e) => setLweNoise(Number(e.target.value))}
              className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-800 accent-emerald-400"
            />
          </div>
        </div>
      </section>

      {/* Side-by-Side Mathematical Visualizers */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Shor Periodicity */}
        <section className="rounded-2xl border border-rose-500/30 bg-slate-900/80 p-5 sm:p-6 shadow-xl">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-rose-200 sm:text-lg">
                <Sigma className="h-4 w-4 text-rose-400" />
                <span>
                  {lang === 'id'
                    ? '1. Kripto Klasik (BTC/ETH/RSA): Pola Garis Rapi'
                    : '1. Classical Crypto (Curves/RSA): Clean Repeating Lines'}
                </span>
              </h3>
              {uiMode === 'pro' && (
                <p className="mt-1 font-mono text-[11px] text-slate-400">
                  f(a, b) = a·G + b·(k·G) = 0 ⇔ a + b·{secretScalar} ≡ 0 (mod 29)
                </p>
              )}
            </div>
            <span className="shrink-0 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[10px] font-bold text-rose-300">
              {lang === 'id' ? 'MUDAH DITEBAK SHOR' : 'SHOR TARGET'}
            </span>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-slate-800 bg-slate-950 p-4">
            <svg viewBox="0 0 290 290" className="h-64 w-64 sm:h-72 sm:w-72">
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
                  r={4}
                  className="fill-rose-400"
                />
              ))}
            </svg>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-rose-400" />
              <span>
                {lang === 'id'
                  ? 'Titik berbaris rapi berulang → Kuantum membaca jarak garisnya dalam sekejap'
                  : 'Evenly spaced parallel lines → Quantum Fourier Transform spots spacing instantly'}
              </span>
            </div>
          </div>

          <p className="mt-3.5 text-sm leading-relaxed text-slate-200">
            {lang === 'id'
              ? 'Di kurva eliptik (Bitcoin/ETH/Solana) & RSA, solusinya berbaris sangat rapi tanpa gangguan. Komputer kuantum menggunakan efek gelombang (QFT) seperti garpu tala untuk langsung menangkap jarak baris tersebut dan menemukan angka rahasia k.'
              : 'In elliptic curves and RSA, valid solutions align into noise-free parallel stripes. A quantum computer uses wave interference (QFT) like a tuning fork to isolate that exact stripe spacing and extract secret k.'}
          </p>
        </section>

        {/* Right: Lattice LWE */}
        <section className="rounded-2xl border border-emerald-500/30 bg-slate-900/80 p-5 sm:p-6 shadow-xl">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-2 font-display text-base font-bold text-emerald-200 sm:text-lg">
                <Binary className="h-4 w-4 text-emerald-400" />
                <span>
                  {lang === 'id'
                    ? '2. Anti-Kuantum (ML-KEM/ML-DSA): Diacak Dengan Noise'
                    : '2. Post-Quantum LWE: Noise Destroys the Pattern'}
                </span>
              </h3>
              {uiMode === 'pro' && (
                <p className="mt-1 font-mono text-[11px] text-slate-400">
                  b = ({secretScalar}·a + e) mod 29, |e| ≤ {lweNoise}
                </p>
              )}
            </div>
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                lweNoise === 0
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'bg-emerald-500/15 text-emerald-300'
              }`}
            >
              {lweNoise === 0
                ? lang === 'id'
                  ? 'POLA BOCOR!'
                  : 'LINEAR (UNSAFE)'
                : lang === 'id'
                  ? 'TAHAN KUANTUM'
                  : 'POST-QUANTUM'}
            </span>
          </div>

          <div className="flex flex-col items-center rounded-xl border border-slate-800 bg-slate-950 p-4">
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
                      r={4}
                      className={lweNoise === 0 ? 'fill-rose-400' : 'fill-emerald-400'}
                    />
                  </g>
                );
              })}
            </svg>
            <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  lweNoise === 0 ? 'bg-rose-400' : 'bg-emerald-400'
                }`}
              />
              <span>
                {lweNoise === 0
                  ? lang === 'id'
                    ? 'Tanpa noise, semua titik sejajar persis (gampang ditebak!)'
                    : 'No noise = straight linear pattern (trivially broken!)'
                  : lang === 'id'
                    ? 'Titik hijau bergeser acak dari garis asli (abu-abu) → Kuantum gagal!'
                    : 'Green points jitter off the gray baseline → Shor QFT fails!'}
              </span>
            </div>
          </div>

          <p className="mt-3.5 text-sm leading-relaxed text-slate-200">
            {lweNoise === 0
              ? lang === 'id'
                ? 'Saat noise = 0, semua titik jatuh tepat pada garis lurus — bahkan laptop biasa pun bisa menebak angka rahasianya dalam sekejap!'
                : 'When noise = 0, every point falls on a straight line — even a regular laptop solves the secret immediately!'
              : lang === 'id'
                ? `Dengan menyelipkan noise acak kecil (±${lweNoise}), titik-titik bergeser dari garis aslinya. Dalam 512–1.024 dimensi (standar ML-KEM / ML-DSA), gelombang kuantum tidak lagi menemukan pola berulang untuk diserang.`
                : `By injecting tiny random noise (±${lweNoise}), points jitter away from any clean line. Across 512–1,024 dimensions (ML-KEM / ML-DSA), quantum computers find no periodic wave to lock onto.`}
          </p>
        </section>
      </div>

      {/* Shor vs Grover Complexity Scaling */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7 shadow-xl">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <GitCompare className="h-5 w-5 text-cyan-400" />
              <span>
                {lang === 'id'
                  ? 'Kenapa AES-256 Tetap Aman, Tapi Kunci Kurva/RSA Tidak?'
                  : 'Why AES-256 Survives Quantum, While Curves & RSA Fail'}
              </span>
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-300">
              {lang === 'id'
                ? 'Pilih target panjang kunci untuk membandingkan efek algoritma Grover vs algoritma Shor.'
                : 'Select target bit-strength to compare Grover’s square-root impact vs Shor’s polynomial break.'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {[128, 192, 256].map((bits) => (
              <button
                key={bits}
                type="button"
                onClick={() => setBitWidth(bits)}
                className={`rounded-xl border px-3.5 py-2 font-mono text-xs font-bold transition ${
                  bitWidth === bits
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                {bits}-bit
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
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-200">
              {bitWidth === 256
                ? lang === 'id'
                  ? '2^128 langkah masih butuh waktu lebih lama dari usia alam semesta. AES-256 & SHA-256 tetap aman!'
                  : '2^128 steps remain physically impossible. AES-256 & SHA-256 stay rock-solid!'
                : lang === 'id'
                  ? `Kekuatan efektifnya terbelah dua jadi ${scalingRows.groverExponent}-bit. Cukup naik ke 256-bit untuk aman penuh.`
                  : `Effective security halves to ${scalingRows.groverExponent}-bit. Upgrade to 256-bit for full protection.`}
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
              ECC-{scalingRows.eccBits} (Shor)
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">
              ~O({scalingRows.eccBits}³) gates
            </div>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-200">
              {lang === 'id'
                ? `Estimasi ~${(scalingRows.eccBits * 5).toLocaleString()}–${(scalingRows.eccBits * 9).toLocaleString()} logical qubits. Memperbesar kunci kurva tidak menghentikan Shor.`
                : `Estimated ~${(scalingRows.eccBits * 5).toLocaleString()}–${(scalingRows.eccBits * 9).toLocaleString()} logical qubits. Larger curves do not defeat Shor.`}
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-950/15 p-4">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-300">
              RSA-{scalingRows.rsaBits} (Shor)
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-white">
              ~O({scalingRows.rsaBits}³) gates
            </div>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-slate-200">
              {lang === 'id'
                ? `RSA-${scalingRows.rsaBits} membuat kunci makin lambat & raksasa, tapi tetap roboh oleh Shor.`
                : `RSA-${scalingRows.rsaBits} bloats key sizes massively yet still collapses under Shor.`}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
