import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Globe,
  Lightbulb,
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
import type { AuditResult, BilingualText, Lang, LiveChainLookup, RiskLevel, UiMode } from '../types/kriptolab';

interface AuditorPanelProps {
  lang: Lang;
  uiMode: UiMode;
  onOpenGlossary: () => void;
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

function getBeginnerSummary(audit: AuditResult): { headline: BilingualText; analogy: BilingualText } {
  if (audit.ecosystem === 'private_key_warning') {
    return {
      headline: {
        id: 'Bahaya! Ini adalah kunci rahasia (Private Key), bukan alamat publik.',
        en: 'Stop! This looks like a Secret Key, not a public address.',
      },
      analogy: {
        id: 'Mengirim atau menempel private key di internet sama seperti memfoto PIN ATM beserta kartunya. Hapus dari kolom dan hanya gunakan alamat penerima.',
        en: 'Pasting a private key online is like posting your ATM PIN publicly. Clear it immediately and only inspect public addresses.',
      },
    };
  }

  if (!audit.valid) {
    return {
      headline: {
        id: 'Format atau kode pemeriksa (checksum) tidak cocok — hati-hati salah ketik.',
        en: 'Invalid format or typo detected in checksum — do not send funds blindly.',
      },
      analogy: {
        id: 'Checksum bekerja seperti digit cek pada nomor rekening bank untuk mencegah typo. Jika gagal, alamat bisa salah kirim permanen.',
        en: 'A checksum acts like the check-digit on a bank account number to stop typos before sending assets.',
      },
    };
  }

  if (audit.ecosystem === 'bitcoin' && audit.formatName.includes('Taproot')) {
    return {
      headline: {
        id: 'Aman dipakai saat ini, tetapi "gembok aslinya" terlihat langsung di alamat.',
        en: 'Safe against classical computers today, but the raw lock face is visible in the address.',
      },
      analogy: {
        id: 'Bayangkan alamat Taproot (bc1p...) seperti pintu brankas transparan: orang belum punya mesin untuk membongkarnya hari ini, tapi wujud gemboknya sudah terpampang untuk komputer kuantum masa depan.',
        en: 'Think of Taproot (bc1p...) like a glass safe door: nobody can crack it today, yet its exact lock pattern sits visible for future quantum computers.',
      },
    };
  }

  if (audit.ecosystem === 'bitcoin') {
    return {
      headline: {
        id: 'Lebih terlindungi selama belum pernah dipakai mengirim koin keluar.',
        en: 'Shielded at rest as long as you have never spent from this address.',
      },
      analogy: {
        id: 'Alamat ini hanya memajang nomor loker hash-nya. Asal kamu tidak memakainya berulang kali untuk transaksi keluar, public key aslinya tetap tersembunyi.',
        en: 'This address only displays a hashed locker number. Provided you do not reuse it after spending, the raw public key stays hidden.',
      },
    };
  }

  if (audit.ecosystem === 'evm') {
    return {
      headline: {
        id: 'Terlindungi selama belum pernah mengirim transaksi, namun terbuka setelah transaksi pertama.',
        en: 'Shielded before your first outgoing transaction, then recoverable forever afterward.',
      },
      analogy: {
        id: 'Di Ethereum, sekali kamu mengirim transaksi (nonce ≥ 1), tanda tangan digitalmu bisa dipakai menebak wujud public key. Untungnya dompet Smart Account (AA) bisa di-upgrade tanpa ganti alamat.',
        en: 'On Ethereum, your very first outgoing tx leaks your public key via signature recovery. Fortunately, Smart Accounts (AA) let you upgrade locks without changing addresses.',
      },
    };
  }

  if (audit.ecosystem === 'solana') {
    if (audit.pubkeyExposedAtRest) {
      return {
        headline: {
          id: 'Alamat dompet Solana adalah public key mentah yang langsung terlihat sejak awal.',
          en: 'A Solana wallet address IS the raw public key, visible from day one.',
        },
        analogy: {
          id: 'Berbeda dengan Bitcoin/ETH yang mengacak alamat dengan hash, alamat Solana langsung menampilkan kunci publik Ed25519 apa adanya.',
          en: 'Unlike Bitcoin/ETH addresses that hash the key first, Solana displays the raw Ed25519 public key directly as your address.',
        },
      };
    }
    return {
      headline: {
        id: 'Ini adalah alamat kontrak (PDA) yang tidak punya private key — aman dari pencurian kunci!',
        en: 'This is a Smart Contract PDA with NO private key at all!',
      },
      analogy: {
        id: 'PDA sengaja diciptakan berada di luar kurva matematika sehingga mustahil ditebak private key-nya, bahkan oleh komputer kuantum. Hanya program/smart contract yang mengendalikannya.',
        en: 'A PDA is mathematically off-curve so no private key can exist for it — only its owning smart contract can authorize actions.',
      },
    };
  }

  if (audit.ecosystem === 'jwt') {
    if (audit.riskLevel === 'quantum_safe') {
      return {
        headline: {
          id: 'Token ini memakai kunci rahasia bersama (simetris), kebal terhadap serangan Shor kuantum.',
          en: 'This token uses a shared symmetric secret — naturally immune to Shor’s algorithm.',
        },
        analogy: {
          id: 'Karena verifikasi dilakukan dengan sandi rahasia internal server (HMAC), tidak ada kunci publik terbuka yang bisa diserang pihak luar.',
          en: 'Because the server signs and checks with an internal secret (HMAC), there is no exposed public key for quantum attackers to target.',
        },
      };
    }
    return {
      headline: {
        id: 'Token login klasik — aman hari ini, namun public key verifikasinya bisa dipalsukan di era kuantum.',
        en: 'Standard web login token — safe today, though public keys allow future quantum forgery.',
      },
      analogy: {
        id: 'Ingat dua hal: tanda tangan JWT hanya membuktikan keaslian (bukan menyembunyikan isi!). Siapa pun sudah bisa membaca payload JSON-nya, dan kunci publiknya perlu migrasi ke ML-DSA di masa depan.',
        en: 'Two key reminders: JWT signatures verify authenticity (they do NOT encrypt the payload!), and public keys should eventually migrate to ML-DSA.',
      },
    };
  }

  if (audit.ecosystem === 'ssh') {
    return {
      headline: {
        id: 'Kunci login SSH klasik — koneksi lalu-lintas bisa dilindungi sekarang dengan OpenSSH 9.9+.',
        en: 'Classical SSH identity key — transport traffic can already be quantum-shielded via OpenSSH 9.9+.',
      },
      analogy: {
        id: 'Kunci .pub SSH mirip kartu akses karyawan yang dipajang di GitHub. Update OpenSSH kamu ke versi ≥ 9.9 agar isi sesi terminal langsung tahan sadapan kuantum (HNDL) hari ini.',
        en: 'An SSH .pub key is like a public badge on GitHub. Upgrading to OpenSSH ≥ 9.9 immediately protects your live terminal traffic against HNDL today.',
      },
    };
  }

  return {
    headline: {
      id: 'Public key mentah terdeteksi — wujud titik kurva langsung terlihat tanpa hash.',
      en: 'Raw public key detected — elliptic curve point is directly visible without hashing.',
    },
    analogy: {
      id: 'Ini adalah titik matematika mentah di kurva secp256k1 (digunakan pada format Bitcoin P2PK awal tahun 2009). Jangan simpan aset jangka panjang pada skrip telanjang seperti ini.',
      en: 'This is a bare secp256k1 curve point (used in 2009 Bitcoin P2PK scripts). Long-term storage should avoid bare public keys.',
    },
  };
}

function getFriendlyPresetLabel(id: string, lang: Lang): { name: string; badge: string } {
  const map: Record<string, { id: [string, string]; en: [string, string] }> = {
    'btc-taproot': { id: ['Bitcoin Taproot (bc1p)', 'Baru'], en: ['Bitcoin Taproot (bc1p)', 'Modern'] },
    'btc-segwit': { id: ['Bitcoin SegWit (bc1q)', 'Aman 1× Pakai'], en: ['Bitcoin SegWit (bc1q)', 'Single-Use'] },
    'btc-legacy': { id: ['Bitcoin Genesis (1A1z)', 'Klasik'], en: ['Bitcoin Genesis (1A1z)', 'Legacy'] },
    'evm-vitalik': { id: ['Ethereum / EVM (0x)', 'Smart Account'], en: ['Ethereum / EVM (0x)', 'EVM'] },
    'sol-wallet': { id: ['Dompet Solana', 'Pubkey Terbuka'], en: ['Solana Wallet', 'Raw Pubkey'] },
    'sol-pda': { id: ['Kontrak Solana (PDA)', 'Tanpa Private Key'], en: ['Solana PDA', 'No Private Key'] },
    'jwt-es256': { id: ['Token Login Web (JWT)', 'Web2 Auth'], en: ['Web Login Token (JWT)', 'Web2 Auth'] },
    'ssh-ed25519': { id: ['Kunci Server (SSH)', 'Developer'], en: ['Server SSH Key', 'Developer'] },
    'raw-sec1': { id: ['Public Key Mentah', 'Titik Kurva'], en: ['Raw Public Key', 'Curve Point'] },
  };
  const entry = map[id];
  if (!entry) return { name: id, badge: '' };
  return { name: entry[lang][0], badge: entry[lang][1] };
}

function SecurityMeter({ bits, lang, isQuantum }: { bits: number; lang: Lang; isQuantum?: boolean }) {
  const pct = bits >= 128 ? 100 : bits >= 80 ? 60 : bits > 0 ? 35 : 8;
  const barColor =
    bits >= 128 ? 'bg-emerald-400' : bits >= 80 ? 'bg-amber-400' : 'bg-rose-500';
  const statusLabel =
    bits >= 128
      ? lang === 'id'
        ? 'Kuat'
        : 'Strong'
      : bits >= 80
        ? lang === 'id'
          ? 'Cukup (Waspada Reuse)'
          : 'Moderate (Do Not Reuse)'
        : isQuantum
          ? lang === 'id'
            ? 'Rentan di Era Kuantum'
            : 'Vulnerable at CRQC'
          : lang === 'id'
            ? 'Kritis / Tidak Valid'
            : 'Critical / Invalid';

  return (
    <div className="mt-2">
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full ${barColor} transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 text-xs font-medium text-slate-300">{statusLabel}</div>
    </div>
  );
}

export function AuditorPanel({ lang, uiMode, onOpenGlossary }: AuditorPanelProps) {
  const [input, setInput] = useState<string>(AUDITOR_PRESETS[0].value);
  const [copied, setCopied] = useState(false);
  const [liveState, setLiveState] = useState<LiveChainLookup>({ status: 'idle', source: '' });
  const [showTechDetails, setShowTechDetails] = useState<boolean>(uiMode === 'pro');

  useEffect(() => {
    setShowTechDetails(uiMode === 'pro');
  }, [uiMode]);

  const audit = useMemo(() => auditCryptoArtifact(input), [input]);
  const riskStyle = getRiskStyles(audit.riskLevel);
  const RiskIcon = riskStyle.Icon;
  const beginnerSummary = useMemo(() => getBeginnerSummary(audit), [audit]);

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
      `Summary: ${t(beginnerSummary.headline, lang)}`,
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
      {/* Step 1: Input & Presets */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-7 shadow-xl backdrop-blur">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              {t(UI_COPY.auditor.title, lang)}
            </h2>
            <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-300">
              {t(UI_COPY.auditor.subtitle, lang)}
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-300">
            <Lock className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? '100% Lokal & Aman' : '100% Local & Private'}</span>
          </div>
        </div>

        {/* Friendly Presets */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t(UI_COPY.auditor.presetsLabel, lang)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {AUDITOR_PRESETS.map((preset) => {
              const active = input.trim() === preset.value.trim();
              const friendly = getFriendlyPresetLabel(preset.id, lang);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setInput(preset.value)}
                  className={`group flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/15 text-cyan-100 shadow-sm shadow-cyan-500/15'
                      : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <span>{uiMode === 'beginner' ? friendly.name : preset.label}</span>
                  <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400 group-hover:text-slate-200">
                    {uiMode === 'beginner' ? friendly.badge : t(preset.tag, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Input Box */}
        <div className="mt-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={2}
            spellCheck={false}
            placeholder={t(UI_COPY.auditor.inputPlaceholder, lang)}
            className="w-full rounded-xl border border-slate-700 bg-slate-950/90 p-3.5 font-mono text-xs sm:text-sm text-cyan-100 placeholder-slate-500 outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
          />
        </div>

        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-950/15 px-3.5 py-2.5 text-xs leading-relaxed text-amber-200/90">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{t(UI_COPY.auditor.securityNotice, lang)}</span>
        </p>
      </section>

      {/* Step 2: Clear Diagnostic Verdict */}
      <section className={`rounded-2xl border ${riskStyle.border} bg-slate-900/85 p-5 sm:p-7 shadow-xl`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-2">
            <div
              className={`inline-flex items-center gap-2 rounded-full border ${riskStyle.border} ${riskStyle.bg} px-3 py-1 text-xs font-bold tracking-wide ${riskStyle.text}`}
            >
              <RiskIcon className="h-4 w-4" />
              <span>{t(audit.riskBadge, lang)}</span>
            </div>
            <h3 className="font-display text-xl font-bold text-white sm:text-2xl">
              {audit.formatName}
            </h3>
            <p className="text-base font-medium leading-snug text-slate-100">
              {t(beginnerSummary.headline, lang)}
            </p>
            {uiMode === 'pro' && (
              <p className="font-mono text-xs text-cyan-300/90">
                {audit.primitive} <span className="text-slate-500">•</span> {audit.mathProblem}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400 hover:text-white"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? t(UI_COPY.auditor.copied, lang) : t(UI_COPY.auditor.copySummary, lang)}</span>
            </button>

            {audit.supportsLiveLookup && audit.liveLookupTarget && (
              <button
                type="button"
                onClick={handleLiveLookup}
                disabled={liveState.status === 'loading'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-60"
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

        {/* Beginner Analogy Callout */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-amber-500/25 bg-gradient-to-r from-amber-950/25 to-slate-950/60 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
              <Lightbulb className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {lang === 'id' ? 'Bahasa Sederhana — Analogi Nyata' : 'In Plain Language — Analogy'}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-slate-200">
                {t(beginnerSummary.analogy, lang)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenGlossary}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-amber-500/30 bg-slate-900/90 px-3 py-1.5 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/20 sm:self-center"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{lang === 'id' ? 'Cek Kamus' : 'Glossary'}</span>
          </button>
        </div>

        {/* 4 Metric Cards with Visual Bars */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <div className="text-xs font-semibold text-slate-400">
              {t(UI_COPY.auditor.classicalBits, lang)}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold text-slate-100">
              {audit.classicalBits}-bit
            </div>
            <SecurityMeter bits={audit.classicalBits} lang={lang} />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <div className="text-xs font-semibold text-slate-400">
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
            <SecurityMeter bits={audit.quantumBits} lang={lang} isQuantum />
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <div className="text-xs font-semibold text-slate-400">
              {t(UI_COPY.auditor.atRestExposure, lang)}
            </div>
            <div
              className={`mt-2 text-sm font-bold leading-snug ${
                audit.pubkeyExposedAtRest ? 'text-rose-300' : 'text-emerald-300'
              }`}
            >
              {audit.pubkeyExposedAtRest
                ? t(UI_COPY.auditor.yesExposed, lang)
                : t(UI_COPY.auditor.noHashed, lang)}
            </div>
            <p className="mt-1.5 text-xs text-slate-400">
              {audit.pubkeyExposedAtRest
                ? lang === 'id'
                  ? 'Kunci publik langsung terbaca di alamat.'
                  : 'Public key sits directly inside address.'
                : lang === 'id'
                  ? 'Kunci asli tidak terlihat sebelum transaksi keluar.'
                  : 'Raw key hidden prior to outgoing spend.'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4">
            <div className="text-xs font-semibold text-slate-400">
              {t(UI_COPY.auditor.checksumLabel, lang)}
            </div>
            <div className="mt-2 flex items-start gap-2 text-xs leading-relaxed font-medium text-slate-200">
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
          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/65 p-4">
            {liveState.status === 'idle' && (
              <p className="text-xs leading-relaxed text-slate-400">
                {t(UI_COPY.auditor.liveLookupHint, lang)}
              </p>
            )}
            {liveState.status === 'loading' && (
              <div className="flex items-center gap-2 text-xs text-cyan-300">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>
                  {lang === 'id'
                    ? 'Memeriksa riwayat publik di jaringan blockchain...'
                    : 'Querying public read-only blockchain node...'}
                </span>
              </div>
            )}
            {liveState.status === 'error' && (
              <p className="text-xs text-rose-300">Lookup failed: {liveState.errorMessage}</p>
            )}
            {liveState.status === 'success' && liveState.summary && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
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
                <p className="text-sm leading-relaxed text-slate-200">{t(liveState.summary, lang)}</p>
              </div>
            )}
          </div>
        )}

        {/* Threat Vectors & Actionable Mitigations */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-rose-500/25 bg-rose-950/15 p-4 sm:p-5">
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-300">
              <ShieldAlert className="h-4 w-4" />
              <span>{t(UI_COPY.auditor.vectorsTitle, lang)}</span>
            </h4>
            <ul className="space-y-2.5 text-sm leading-relaxed text-slate-200">
              {audit.attackVectors.map((vec, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                  <span>{t(vec, lang)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-4 sm:p-5">
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <ShieldCheck className="h-4 w-4" />
              <span>{t(UI_COPY.auditor.mitigationTitle, lang)}</span>
            </h4>
            <ul className="space-y-2.5 text-sm leading-relaxed text-slate-200">
              {audit.mitigations.map((mit, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                  <span>{t(mit, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Collapsible Technical Binary Decode */}
        <div className="mt-5 overflow-hidden rounded-xl border border-slate-800 bg-slate-950/75">
          <button
            type="button"
            onClick={() => setShowTechDetails((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-300 transition hover:bg-slate-900/80 hover:text-white"
          >
            <span>{t(UI_COPY.auditor.detailsTitle, lang)}</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-300">
              <span>
                {showTechDetails
                  ? lang === 'id'
                    ? 'Sembunyikan'
                    : 'Hide'
                  : lang === 'id'
                    ? 'Buka Detail'
                    : 'Show Details'}
              </span>
              {showTechDetails ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </button>

          {showTechDetails && (
            <div className="border-t border-slate-800 px-4 py-4 space-y-3">
              <p className="text-sm leading-relaxed text-slate-300">{t(audit.explanation, lang)}</p>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 px-3 py-2 font-mono text-xs text-cyan-200">
                {audit.primitive} • {audit.mathProblem}
              </div>
              {audit.details.length > 0 && (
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
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
