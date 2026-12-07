import type { BilingualText } from '../types/kriptolab';

export interface GlossaryTerm {
  id: string;
  term: BilingualText;
  tag: BilingualText;
  definition: BilingualText;
  analogy: BilingualText;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'pubkey-privkey',
    term: { id: 'Public Key vs Private Key', en: 'Public Key vs Private Key' },
    tag: { id: 'Dasar', en: 'Basics' },
    definition: {
      id: 'Public key adalah identitas/nomor rekening yang aman dibagikan ke publik. Private key adalah kunci rahasia untuk menyetujui transaksi atau membuka pesan.',
      en: 'A public key is an open identifier you can share safely. A private key is your secret key used to authorize transactions or decrypt data.',
    },
    analogy: {
      id: 'Public key = gembok terbuka atau alamat email. Private key = anak kunci fisik atau password-nya.',
      en: 'Public key = an open padlock or mailbox slot. Private key = the unique key that unlocks it.',
    },
  },
  {
    id: 'hash',
    term: { id: 'Hash (SHA-256 / HASH160 / Keccak)', en: 'Hash (SHA-256 / HASH160 / Keccak)' },
    tag: { id: 'Pelindung', en: 'Shield' },
    definition: {
      id: 'Fungsi satu arah yang mengubah data apa pun menjadi sidik jari acak berukuran tetap. Mudah dihitung maju, mustahil dibalik menjadi data asli.',
      en: 'A one-way mathematical blender turning any data into a fixed-length fingerprint. Easy to compute forward, infeasible to reverse.',
    },
    analogy: {
      id: 'Seperti memblender buah jadi jus: dari apel gampang jadi jus, tapi mustahil mengembalikan jus menjadi buah apel utuh.',
      en: 'Like blending fruit into a smoothie: trivial to make, impossible to un-blend back into the original fruit.',
    },
  },
  {
    id: 'shor',
    term: { id: 'Algoritma Shor (Ancaman Kuantum)', en: "Shor's Algorithm (Quantum Threat)" },
    tag: { id: 'Kuantum', en: 'Quantum' },
    definition: {
      id: 'Algoritma komputer kuantum yang sangat cepat menemukan pola berulang pada matematika Kurva Eliptik (Bitcoin/ETH/Solana) & RSA, sehingga bisa menebak private key dari public key.',
      en: 'A quantum algorithm that finds hidden repeating periods in Elliptic Curves (BTC/ETH/Solana) and RSA, allowing private key recovery from an exposed public key.',
    },
    analogy: {
      id: 'Jika gembok klasik butuh miliaran tahun dicoba satu per satu, Shor memakai resonansi gelombang kuantum untuk langsung menemukan ritme gerigi kuncinya.',
      en: 'Instead of trying keys one by one for billions of years, Shor uses quantum wave interference to hear the exact rhythm of the lock pins.',
    },
  },
  {
    id: 'grover',
    term: { id: 'Algoritma Grover (Mitos Hash & AES)', en: "Grover's Algorithm (Hash & AES Myth)" },
    tag: { id: 'Fakta vs Mitos', en: 'Myth Buster' },
    definition: {
      id: 'Algoritma pencarian kuantum yang hanya memangkas keamanan jadi setengah bit-nya (akar kuadrat). Akibatnya AES-256 dan SHA-256 tetap jauh di luar jangkauan komputer kuantum.',
      en: 'A quantum search speedup that only halves bit-strength (square root). AES-256 and SHA-256 stay around 128-bit quantum security — still unbreakable.',
    },
    analogy: {
      id: 'Bukan pintu ajaib, hanya mempercepat pencarian acak. Solusinya cukup pakai kunci dua kali lebih panjang (256-bit) dan tetap aman.',
      en: 'Not a magic backdoor — just faster brute-force search. Doubling key size to 256 bits keeps it completely safe.',
    },
  },
  {
    id: 'hndl',
    term: { id: 'HNDL (Harvest Now, Decrypt Later)', en: 'HNDL (Harvest Now, Decrypt Later)' },
    tag: { id: 'Darurat Sekarang', en: 'Urgent Today' },
    definition: {
      id: 'Serangan di mana penyadap menyalin lalu-lintas internet terenkripsi hari ini lalu menyimpannya di harddisk untuk dibongkar bertahun-tahun lagi saat komputer kuantum sudah matang.',
      en: 'An attack where adversaries record encrypted internet traffic today and store it to decrypt years later once quantum hardware matures.',
    },
    analogy: {
      id: 'Seperti pencuri membawa pulang brankas terkunci hari ini bukan karena bisa membukanya sekarang, melainkan menunggu alat las canggih 10 tahun lagi.',
      en: 'Like stealing a locked safe today and waiting 10 years for a laser cutter to open old secrets.',
    },
  },
  {
    id: 'pqc',
    term: { id: 'Post-Quantum Cryptography (PQC / NIST FIPS)', en: 'Post-Quantum Cryptography (PQC / NIST FIPS)' },
    tag: { id: 'Solusi', en: 'Solution' },
    definition: {
      id: 'Standar algoritma matematika baru (ML-KEM, ML-DSA, SLH-DSA) yang berjalan di komputer/HP biasa saat ini, tetapi kebal terhadap komputer klasik maupun kuantum.',
      en: 'Next-generation math standards (ML-KEM, ML-DSA, SLH-DSA) that run on normal laptops and phones today while resisting both classical and quantum computers.',
    },
    analogy: {
      id: 'Tidak perlu punya komputer kuantum untuk memakainya — cukup mengganti jenis gembok biasa ke gembok berdesain labirin multidimensi.',
      en: 'You do not need a quantum computer to run PQC — it simply upgrades normal software locks to high-dimensional math puzzles.',
    },
  },
  {
    id: 'lwe',
    term: { id: 'Lattice & Learning With Errors (LWE)', en: 'Lattice & Learning With Errors (LWE)' },
    tag: { id: 'Matematika', en: 'Math' },
    definition: {
      id: 'Masalah matematika kisi berdimensi tinggi yang sengaja ditambahkan galat/noise acak kecil agar komputer kuantum tidak menemukan pola periodik yang rapi.',
      en: 'High-dimensional grid math where deliberate tiny random noise breaks clean periodicity so quantum Fourier transforms fail.',
    },
    analogy: {
      id: 'Mencari titik terdekat di tengah ribuan kabut/noise di ruang 1.000 dimensi — sangat mudah jika punya petanya (private key), mustahil tanpa itu.',
      en: 'Finding the nearest grid point inside a noisy 1,000-dimensional fog — effortless with the secret trapdoor, intractable without it.',
    },
  },
  {
    id: 'taproot-segwit',
    term: { id: 'Bitcoin SegWit (bc1q) vs Taproot (bc1p)', en: 'Bitcoin SegWit (bc1q) vs Taproot (bc1p)' },
    tag: { id: 'Bitcoin', en: 'Bitcoin' },
    definition: {
      id: 'SegWit (bc1q) menyembunyikan public key di balik hash sampai koin dibelanjakan. Taproot (bc1p) menaruh public key x-only langsung di alamat demi fitur smart script & efisiensi.',
      en: 'SegWit (bc1q) hides the public key behind a hash until spent. Taproot (bc1p) embeds the x-only public key directly in the address for efficiency.',
    },
    analogy: {
      id: 'SegWit seperti menitipkan loker bernomor kode (isi aslinya baru terlihat saat diambil); Taproot seperti menempelkan foto gemboknya di depan pintu sejak awal.',
      en: 'SegWit is like a coded locker claim ticket; Taproot displays the lock face directly on the door from day one.',
    },
  },
  {
    id: 'aa',
    term: { id: 'Account Abstraction (ERC-4337 / EIP-7702)', en: 'Account Abstraction (ERC-4337 / EIP-7702)' },
    tag: { id: 'Ethereum', en: 'Ethereum' },
    definition: {
      id: 'Arsitektur dompet pintar di EVM yang memisahkan alamat dompet dari algoritma tanda tangannya, sehingga aturan verifikasi bisa di-upgrade ke PQC tanpa mengganti alamat.',
      en: 'Smart wallet architecture on EVM separating your account address from its signature verifier, allowing PQC upgrades without changing addresses.',
    },
    analogy: {
      id: 'Seperti pintu rumah yang bisa ganti kunci biasa ke sidik jari atau kartu PQC tanpa harus membongkar nomor rumah.',
      en: 'Upgrading your front door deadbolt to biometrics without moving to a new street address.',
    },
  },
  {
    id: 'snark-stark',
    term: { id: 'ZK-SNARK vs ZK-STARK', en: 'ZK-SNARK vs ZK-STARK' },
    tag: { id: 'Zero-Knowledge', en: 'Zero-Knowledge' },
    definition: {
      id: 'SNARK memakai kurva eliptik/pairing (ukuran bukti mini, tapi rentan pemalsuan bukti di era kuantum). STARK hanya memakai hash (ukuran lebih besar, tapi tahan kuantum alami).',
      en: 'SNARKs rely on elliptic curve pairings (tiny proofs, vulnerable to quantum proof forgery). STARKs rely purely on hashes (larger proofs, quantum-resistant).',
    },
    analogy: {
      id: 'SNARK = kuitansi super ringkas bersegel kurva eliptik. STARK = bundel segel hash yang lebih tebal tapi tidak butuh kurva sama sekali.',
      en: 'SNARK = ultra-compact receipt sealed with curves. STARK = thicker hash-sealed bundle with zero curve assumptions.',
    },
  },
];
