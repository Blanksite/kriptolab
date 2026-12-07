import type { Lang } from '../types/kriptolab';

export const UI_COPY = {
  brandName: 'KriptoLab',
  tagline: {
    id: 'Workbench Kriptografi Universal & Post-Kuantum',
    en: 'Universal Cryptography & Post-Quantum Workbench',
  },
  heroBadge: {
    id: '100% Eksekusi Kriptografi Asli di Browser',
    en: '100% Real Client-Side Cryptography Execution',
  },
  heroTitle: {
    id: 'Bedah Kriptografi Lintas Chain, Web2, & Post-Quantum — Tanpa Mitos.',
    en: 'Audit Multi-Chain, Web2 & Post-Quantum Cryptography — Zero Hype.',
  },
  heroSubtitle: {
    id: 'Validasi eksposur kunci publik (BTC, EVM, Solana, JWT, SSH), jalankan benchmark NIST FIPS 203/204/205 langsung di mesin Anda, dan pahami batas matematis algoritma Shor vs Lattice LWE.',
    en: 'Inspect public key exposure (BTC, EVM, Solana, JWT, SSH), benchmark live NIST FIPS 203/204/205 primitives in your browser, and explore why Shor breaks curves while LWE lattices hold.',
  },
  tabs: {
    auditor: {
      id: '1. Auditor Universal',
      en: '1. Universal Auditor',
    },
    benchmark: {
      id: '2. Lab & Benchmark PQC',
      en: '2. Live PQC Lab',
    },
    matrix: {
      id: '3. Matriks Protokol & ZK',
      en: '3. Protocol & ZK Matrix',
    },
    math: {
      id: '4. Intuisi Matematika',
      en: '4. Math Intuition',
    },
  },
  auditor: {
    title: {
      id: 'Auditor Artefak & Alamat Universal',
      en: 'Universal Artifact & Address Auditor',
    },
    subtitle: {
      id: 'Tempel alamat Bitcoin (1.../3.../bc1q.../bc1p...), alamat EVM (0x...), public key Solana (Base58), token JWT (eyJ...), atau OpenSSH public key. Semua parsing & checksum berjalan lokal.',
      en: 'Paste a Bitcoin address (1.../3.../bc1q.../bc1p...), EVM address (0x...), Solana Base58 pubkey, JWT token (eyJ...), or OpenSSH public key. All parsing & checksum verification runs locally.',
    },
    inputPlaceholder: {
      id: 'Tempel alamat BTC/EVM/Solana, JWT, SSH public key, atau compressed pubkey hex...',
      en: 'Paste BTC/EVM/Solana address, JWT, SSH public key, or compressed pubkey hex...',
    },
    presetsLabel: {
      id: 'Contoh Cepat:',
      en: 'Quick Samples:',
    },
    liveLookupBtn: {
      id: 'Cek Status On-Chain Publik (Opsional)',
      en: 'Check Public On-Chain Exposure (Optional)',
    },
    liveLookupHint: {
      id: 'Hanya membaca status transaksi/nonce publik (read-only) untuk melihat apakah public key sudah pernah terekspos di blockchain.',
      en: 'Read-only lookup of public tx count / nonce to verify whether the public key has already been exposed on-chain.',
    },
    copySummary: {
      id: 'Salin Ringkasan Teknis',
      en: 'Copy Technical Summary',
    },
    copied: {
      id: 'Tersalin!',
      en: 'Copied!',
    },
    classicalBits: {
      id: 'Keamanan Klasik',
      en: 'Classical Security',
    },
    quantumBits: {
      id: 'Keamanan Pasca-Kuantum',
      en: 'Post-Quantum Security',
    },
    atRestExposure: {
      id: 'Eksposur Pubkey At-Rest',
      en: 'Pubkey Exposed At-Rest',
    },
    yesExposed: {
      id: 'YA — Terekspos Langsung',
      en: 'YES — Directly Exposed',
    },
    noHashed: {
      id: 'TIDAK — Di Balik Hash',
      en: 'NO — Hash-Shielded',
    },
    checksumLabel: {
      id: 'Status Checksum / Struktur',
      en: 'Checksum / Structure',
    },
    vectorsTitle: {
      id: 'Vektor Ancaman Relevan',
      en: 'Relevant Threat Vectors',
    },
    mitigationTitle: {
      id: 'Mitigasi & Jalur Upgrade',
      en: 'Mitigations & Upgrade Path',
    },
    detailsTitle: {
      id: 'Dekode Biner & Parameter',
      en: 'Binary Decode & Parameters',
    },
    securityNotice: {
      id: 'Privasi Terjaga: KriptoLab tidak pernah meminta atau menyimpan private key / seed phrase. Input yang terdeteksi menyerupai secret key diblokir dari lookup jaringan.',
      en: 'Privacy Guard: KriptoLab never asks for or stores private keys / seed phrases. Inputs resembling secret keys are strictly blocked from network lookups.',
    },
  },
  benchmark: {
    title: {
      id: 'Benchmark Kriptografi Klasik vs NIST Post-Quantum (Live)',
      en: 'Live Classical vs NIST Post-Quantum Cryptography Lab',
    },
    subtitle: {
      id: 'Setiap klik menjalankan KeyGen, Sign/Encapsulate, Verify/Decapsulate, dan Tamper Check 1-bit secara nyata di browser menggunakan @noble/curves dan @noble/post-quantum.',
      en: 'Every run executes real KeyGen, Sign/Encapsulate, Verify/Decapsulate, and 1-bit Tamper Check inside your browser using @noble/curves and @noble/post-quantum.',
    },
    messageLabel: {
      id: 'Pesan Uji Kriptografi (UTF-8):',
      en: 'Cryptographic Test Message (UTF-8):',
    },
    runAllBtn: {
      id: 'Jalankan Suite Penuh (11 Algoritma)',
      en: 'Run Full Suite (11 Algorithms)',
    },
    runningBtn: {
      id: 'Menjalankan Operasi Matematika...',
      en: 'Executing Real Math...',
    },
    runSingleBtn: {
      id: 'Jalankan',
      en: 'Run',
    },
    tamperVerifyNote: {
      id: 'Seluruh operasi menyertakan uji negatif (membalik 1 bit pesan/ciphertext) untuk membuktikan integritas verifikasi.',
      en: 'All runs include a negative tamper test (flipping 1 bit of payload/ciphertext) to prove verification rejects forgery.',
    },
    blockspaceTitle: {
      id: 'Simulator Dampak Ukuran Data: Blockspace L1 & MTU Jaringan',
      en: 'Payload Footprint Simulator: L1 Blockspace & Network MTU',
    },
    blockspaceSubtitle: {
      id: 'Lihat mengapa migrasi mentah ke Post-Quantum Signatures bukan sekadar "ganti fungsi library", melainkan tantangan kapasitas blok blockchain dan paket TLS/UDP.',
      en: 'See why naive migration to Post-Quantum Signatures is a bandwidth & blockspace bottleneck — explaining why L1s research aggregation/ZK recursion.',
    },
    txSliderLabel: {
      id: 'Jumlah Transaksi / Handshake yang Dibandingkan:',
      en: 'Transactions / Handshakes to Compare:',
    },
  },
  matrix: {
    title: {
      id: 'Matriks Ancaman Universal: L1 Chains, ZK Proofs, & Web2',
      en: 'Universal Threat Matrix: L1 Chains, ZK Proofs & Web2',
    },
    subtitle: {
      id: 'Membedakan risiko nyata hari ini (Harvest Now, Decrypt Later pada enkripsi) vs risiko masa depan saat komputer kuantum fault-tolerant (CRQC) hadir.',
      en: 'Distinguish urgent present-day threats (Harvest Now, Decrypt Later on key exchange) from future CRQC threats (signature forgery & ZK soundness breaks).',
    },
    filters: {
      all: { id: 'Semua Ekosistem', en: 'All Ecosystems' },
      l1_chain: { id: 'L1 Blockchains', en: 'L1 Blockchains' },
      zk_proof: { id: 'Zero-Knowledge (SNARK vs STARK)', en: 'Zero-Knowledge (SNARK vs STARK)' },
      web2_infra: { id: 'Web2 / TLS / Auth', en: 'Web2 / TLS / Auth' },
      symmetric_hash: { id: 'Simetris & Hash', en: 'Symmetric & Hashing' },
    },
  },
  math: {
    title: {
      id: 'Intuisi Matematika: Mengapa Shor Menjebol Kurva, Bukan Lattice?',
      en: 'Math Intuition: Why Shor Breaks Curves, Not LWE Lattices',
    },
    subtitle: {
      id: 'Eksperimen interaktif membandingkan keteraturan periodik grup siklik (ECDSA/RSA) dengan kebisingan galat LWE (ML-KEM/ML-DSA) serta skala kompleksitas Shor vs Grover.',
      en: 'Interactive exploration comparing periodic cyclic subgroups (ECDSA/RSA) with noisy Learning With Errors lattices (ML-KEM/ML-DSA) and Shor vs Grover scaling.',
    },
  },
  footer: {
    id: 'Dibangun dengan @noble/curves, @noble/post-quantum, @noble/hashes, & @scure/base • Zero Tracking • Open Source Audit Lab',
    en: 'Powered by @noble/curves, @noble/post-quantum, @noble/hashes, & @scure/base • Zero Tracking • Open Source Audit Lab',
  },
} as const;

export function t(text: { id: string; en: string }, lang: Lang): string {
  return text[lang];
}
