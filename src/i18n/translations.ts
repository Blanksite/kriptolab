import type { Lang } from '../types/kriptolab';

export const UI_COPY = {
  brandName: 'KriptoLab',
  tagline: {
    id: 'Lab Kriptografi & Keamanan Pasca-Kuantum untuk Semua',
    en: 'Universal Cryptography & Post-Quantum Lab for Everyone',
  },
  heroBadge: {
    id: '100% Berjalan Lokal di Browser • Tanpa Mengirim Private Key',
    en: '100% Local in Browser • Never Touches Private Keys',
  },
  heroTitle: {
    id: 'Pahami & Cek Keamanan Kriptografi — Jelas, Nyata, Tanpa Mitos.',
    en: 'Inspect & Understand Cryptography — Clear, Real, Zero Hype.',
  },
  heroSubtitle: {
    id: 'Cek apakah alamat dompet crypto, token login (JWT), atau kunci server (SSH) kamu terekspos terhadap komputer kuantum, lalu uji langsung teknologi enkripsi anti-kuantum terbaru di sini.',
    en: 'Check whether your crypto wallet address, login token (JWT), or SSH key is exposed to future quantum attacks, and test real post-quantum encryption live in your browser.',
  },
  modes: {
    beginner: { id: 'Mode Pemula', en: 'Beginner Mode' },
    pro: { id: 'Mode Pro / Teknis', en: 'Pro / Technical' },
    glossary: { id: 'Kamus Istilah', en: 'Glossary' },
  },
  tabs: {
    auditor: {
      title: { id: '1. Cek Keamanan', en: '1. Safety Check' },
      subtitle: { id: 'Audit alamat BTC/ETH/SOL, JWT & SSH', en: 'Audit BTC/ETH/SOL, JWT & SSH' },
    },
    benchmark: {
      title: { id: '2. Uji Live Enkripsi', en: '2. Live Crypto Lab' },
      subtitle: { id: 'Tes kecepatan & ukuran anti-kuantum', en: 'Benchmark classical vs PQC live' },
    },
    matrix: {
      title: { id: '3. Peta Risiko', en: '3. Risk Map' },
      subtitle: { id: 'Apa yang bahaya sekarang vs nanti?', en: 'Urgent today vs long-term risks' },
    },
    math: {
      title: { id: '4. Cara Kerja Kuantum', en: '4. How Quantum Works' },
      subtitle: { id: 'Visualisasi pola vs noise acak', en: 'Visualizing patterns vs LWE noise' },
    },
  },
  auditor: {
    title: {
      id: 'Cek Eksposur Alamat Dompet, Token, & Kunci Publik',
      en: 'Check Wallet Address, Token & Public Key Exposure',
    },
    subtitle: {
      id: 'Pilih contoh di bawah untuk langsung melihat cara kerjanya, atau tempel alamat publik kamu (Bitcoin, Ethereum, Solana, JWT, SSH). Semua pengecekan format berjalan lokal di perangkatmu.',
      en: 'Pick a quick example below to see how it works, or paste your own public address/token (Bitcoin, Ethereum, Solana, JWT, SSH). All format checks stay 100% on your device.',
    },
    inputPlaceholder: {
      id: 'Tempel alamat Bitcoin / Ethereum / Solana, token JWT, atau SSH public key di sini...',
      en: 'Paste Bitcoin / Ethereum / Solana address, JWT token, or SSH public key here...',
    },
    presetsLabel: {
      id: 'Coba Contoh Siap Pakai (Klik Salah Satu):',
      en: 'Try Ready-Made Examples (Click Any):',
    },
    liveLookupBtn: {
      id: 'Cek Riwayat On-Chain Publik',
      en: 'Check Public On-Chain History',
    },
    liveLookupHint: {
      id: 'Opsional: Mengintip status publik (read-only) untuk memastikan alamat ini belum pernah membocorkan public key lewat transaksi keluar.',
      en: 'Optional: Read-only lookup to check whether an outgoing transaction has already revealed the raw public key on-chain.',
    },
    copySummary: {
      id: 'Salin Hasil Audit',
      en: 'Copy Audit Summary',
    },
    copied: {
      id: 'Tersalin!',
      en: 'Copied!',
    },
    classicalBits: {
      id: 'Keamanan Saat Ini (Klasik)',
      en: 'Current Security (Classical)',
    },
    quantumBits: {
      id: 'Keamanan Era Kuantum',
      en: 'Quantum-Era Security',
    },
    atRestExposure: {
      id: 'Status Kunci Publik di Alamat',
      en: 'Public Key Visibility',
    },
    yesExposed: {
      id: 'Terbuka Langsung di Alamat',
      en: 'Visible Directly in Address',
    },
    noHashed: {
      id: 'Tersembunyi di Balik Hash',
      en: 'Hidden Behind a Hash',
    },
    checksumLabel: {
      id: 'Validasi Format & Checksum',
      en: 'Format & Checksum Check',
    },
    vectorsTitle: {
      id: 'Kenapa Bisa Rentan / Perlu Waspada?',
      en: 'Why Is This Exposed / What Is the Risk?',
    },
    mitigationTitle: {
      id: 'Apa yang Sebaiknya Dilakukan?',
      en: 'What Should You Do?',
    },
    detailsTitle: {
      id: 'Detail Teknis & Dekode Biner (Untuk Developer)',
      en: 'Technical Details & Binary Decode (For Developers)',
    },
    securityNotice: {
      id: 'Keamanan Terjaga: Jangan pernah memasukkan Seed Phrase (12/24 kata) atau Private Key. Jika terdeteksi secret key, KriptoLab otomatis memblokir akses jaringan.',
      en: 'Safety First: Never paste a Seed Phrase or Private Key. If secret key material is detected, KriptoLab blocks all network requests automatically.',
    },
  },
  benchmark: {
    title: {
      id: 'Lab Simulasi Live: Kriptografi Sekarang vs Anti-Kuantum',
      en: 'Live Lab: Current Cryptography vs Post-Quantum Standards',
    },
    subtitle: {
      id: 'Klik tombol hijau untuk menjalankan perhitungan matematika asli di browser dan lihat bedanya kecepatan serta ukuran data antara sistem saat ini dan standar NIST Post-Quantum (ML-DSA, ML-KEM, SLH-DSA).',
      en: 'Click Run to execute real cryptography directly in your browser and compare speed and data size between today’s schemes and NIST Post-Quantum standards.',
    },
    messageLabel: {
      id: 'Pesan Uji yang Akan Ditandatangani (Boleh Diedit):',
      en: 'Test Message to Sign (Editable):',
    },
    runAllBtn: {
      id: 'Jalankan Semua Simulasi (11 Algoritma)',
      en: 'Run Full Simulation (11 Algorithms)',
    },
    runningBtn: {
      id: 'Sedang Menghitung...',
      en: 'Computing Live...',
    },
    runSingleBtn: {
      id: 'Tes',
      en: 'Run',
    },
    tamperVerifyNote: {
      id: 'Setiap tes otomatis mencoba merusak 1 bit data untuk membuktikan algoritma langsung menolak manipulasi.',
      en: 'Every run flips 1 bit in a tamper test to prove the verifier immediately catches forgery.',
    },
    blockspaceTitle: {
      id: 'Kenapa Blockchain Tidak Bisa Ganti Dalam Semalam? (Simulasi Ukuran)',
      en: 'Why Blockchains Cannot Switch Overnight (Size Impact Simulator)',
    },
    blockspaceSubtitle: {
      id: 'Tanda tangan anti-kuantum jauh lebih aman, tapi ukuran datanya puluhan hingga ratusan kali lebih gemuk. Geser slider di bawah untuk melihat dampaknya pada ruang blok & jaringan.',
      en: 'Post-quantum signatures are quantum-safe, but their payloads are dozens to hundreds of times larger. Drag the slider to see the impact on blockspace and bandwidth.',
    },
    txSliderLabel: {
      id: 'Simulasikan Jumlah Transaksi / Koneksi:',
      en: 'Simulate Number of Transactions / Connections:',
    },
  },
  matrix: {
    title: {
      id: 'Peta Risiko Universal: Apa yang Bahaya Hari Ini vs Masa Depan?',
      en: 'Universal Risk Map: Urgent Today vs Long-Term Horizon',
    },
    subtitle: {
      id: 'Tidak semua teknologi terkena dampak yang sama. Gunakan filter untuk melihat mana yang mendesak di-upgrade sekarang (enkripsi pesan/web) dan mana yang aman.',
      en: 'Not every system faces the same threat. Filter by category to see what needs urgent action today versus what remains completely safe.',
    },
    filters: {
      all: { id: 'Semua Sistem', en: 'All Systems' },
      l1_chain: { id: 'Blockchain (BTC/ETH/SOL)', en: 'Blockchains (BTC/ETH/SOL)' },
      zk_proof: { id: 'Zero-Knowledge (SNARK vs STARK)', en: 'Zero-Knowledge (SNARK vs STARK)' },
      web2_infra: { id: 'Web, Chat & Login (TLS/JWT)', en: 'Web, Chat & Login (TLS/JWT)' },
      symmetric_hash: { id: 'Enkripsi & Hash (AES/SHA)', en: 'Encryption & Hash (AES/SHA)' },
    },
  },
  math: {
    title: {
      id: 'Intuisi Visual: Kenapa Kuantum Bisa Bobol Kurva, Tapi Bingung Hadapi Lattice?',
      en: 'Visual Intuition: Why Quantum Breaks Curves, Not Noisy Lattices',
    },
    subtitle: {
      id: 'Tidak perlu jago kalkulus — cukup lihat perbedaan pola titik merah (rapi & berulang) vs titik hijau (diacak dengan noise) di bawah ini.',
      en: 'No advanced math degree needed — compare the clean repeating red pattern versus the noisy green cloud below.',
    },
  },
  footer: {
    id: 'Ditenagai pustaka teraudit @noble/curves, @noble/post-quantum, @noble/hashes & @scure/base • Tanpa Pelacakan',
    en: 'Powered by audited @noble/curves, @noble/post-quantum, @noble/hashes & @scure/base • Zero Tracking',
  },
} as const;

export function t(text: { id: string; en: string }, lang: Lang): string {
  return text[lang];
}
