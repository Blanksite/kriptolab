import { ed25519 } from '@noble/curves/ed25519.js';
import { p256 } from '@noble/curves/nist.js';
import { schnorr, secp256k1 } from '@noble/curves/secp256k1.js';
import { ripemd160 } from '@noble/hashes/legacy.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { base58, base64, base64urlnopad, bech32, bech32m, createBase58check } from '@scure/base';
import type { AuditDetailRow, AuditResult, BilingualText } from '../types/kriptolab';

const base58checkSha256 = createBase58check(sha256);
const textDecoder = new TextDecoder('utf-8', { fatal: false });

function bytesToBigInt(bytes: Uint8Array): bigint {
  let result = 0n;
  for (const byte of bytes) {
    result = (result << 8n) | BigInt(byte);
  }
  return result;
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function parseSshWireFields(blob: Uint8Array): Uint8Array[] {
  const fields: Uint8Array[] = [];
  let offset = 0;
  while (offset + 4 <= blob.length) {
    const len = readUint32BE(blob, offset);
    offset += 4;
    if (offset + len > blob.length) {
      throw new Error('Truncated SSH wire field');
    }
    fields.push(blob.subarray(offset, offset + len));
    offset += len;
  }
  if (offset !== blob.length) {
    throw new Error('Trailing bytes in SSH wire blob');
  }
  return fields;
}

function mpintBitLength(bytes: Uint8Array): number {
  let idx = 0;
  while (idx < bytes.length && bytes[idx] === 0) {
    idx++;
  }
  if (idx >= bytes.length) return 0;
  const first = bytes[idx];
  const leadingBits = 32 - Math.clz32(first);
  return (bytes.length - idx - 1) * 8 + leadingBits;
}

export function computeEip55Address(hexNoPrefixLower: string): string {
  const lower = hexNoPrefixLower.toLowerCase();
  const hashHex = bytesToHex(keccak_256(new TextEncoder().encode(lower)));
  let checksummed = '0x';
  for (let i = 0; i < 40; i++) {
    const ch = lower[i];
    if (ch >= 'a' && ch <= 'f' && parseInt(hashHex[i], 16) >= 8) {
      checksummed += ch.toUpperCase();
    } else {
      checksummed += ch;
    }
  }
  return checksummed;
}

function checkPrivateKeyLeak(input: string): AuditResult | null {
  const trimmed = input.trim();
  const isPemPriv = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/i.test(trimmed);
  let isBitcoinWif = false;

  if (/^[5KLc9][1-9A-HJ-NP-Za-km-z]{49,51}$/.test(trimmed)) {
    try {
      const decoded = base58checkSha256.decode(trimmed);
      if (
        (decoded[0] === 0x80 || decoded[0] === 0xef) &&
        (decoded.length === 33 || decoded.length === 34)
      ) {
        isBitcoinWif = true;
      }
    } catch {
      // Not valid WIF checksum
    }
  }

  let isSolanaByteArray = false;
  if (/^\[\s*\d+(?:\s*,\s*\d+){63}\s*\]$/.test(trimmed)) {
    isSolanaByteArray = true;
  }

  if (!isPemPriv && !isBitcoinWif && !isSolanaByteArray) {
    return null;
  }

  return {
    valid: true,
    ecosystem: 'private_key_warning',
    formatName: isPemPriv
      ? 'PEM Private Key Material'
      : isBitcoinWif
        ? 'Bitcoin WIF Secret Key'
        : 'Solana 64-Byte Keypair Array',
    riskLevel: 'quantum_exposed',
    riskBadge: {
      id: 'PERINGATAN KEAMANAN — SECRET KEY TERDETEKSI',
      en: 'SECURITY WARNING — SECRET KEY DETECTED',
    },
    primitive: 'Raw Private / Secret Key Material',
    mathProblem: 'Secret Exposure (Operational Security Risk)',
    classicalBits: 0,
    quantumBits: 0,
    pubkeyExposedAtRest: true,
    checksumStatus: {
      checked: true,
      valid: true,
      detail: {
        id: 'Kunci privat terdeteksi — lookup jaringan diblokir demi keamanan.',
        en: 'Private key format detected — network lookups blocked for safety.',
      },
    },
    attackVectors: [
      {
        id: 'Jangan pernah menempelkan private key, WIF, atau seed phrase ke website mana pun (termasuk halaman ini).',
        en: 'Never paste raw private keys, WIF strings, or seed phrases into any web app.',
      },
    ],
    mitigations: [
      {
        id: 'Gunakan hanya public address, xpub/public key, atau signed JWT/SSH public key untuk audit.',
        en: 'Only audit public addresses, public keys, or public token/SSH artifacts.',
      },
    ],
    explanation: {
      id: 'KriptoLab mendeteksi format private key dan memblokir seluruh pemanggilan API eksternal secara otomatis. Bersihkan kolom input dan hanya gunakan alamat atau public key.',
      en: 'KriptoLab detected private key material and blocked all external lookups automatically. Clear the input and paste only a public address or public key.',
    },
    details: [
      {
        label: { id: 'Tindakan Proteksi', en: 'Protection Action' },
        value: 'Zero-network local warning triggered',
      },
    ],
    supportsLiveLookup: false,
  };
}

function tryParseBitcoin(trimmed: string): AuditResult | null {
  const lower = trimmed.toLowerCase();

  // 1. Bech32 / Bech32m (SegWit v0 & Taproot v1)
  if (/^(bc1|tb1|bcrt1)[ac-hj-np-z02-9]{11,87}$/.test(lower)) {
    const isMixedCase = trimmed !== lower && trimmed !== trimmed.toUpperCase();
    if (isMixedCase) {
      return invalidResult('bitcoin', 'Bitcoin Bech32 / Bech32m', {
        id: 'Huruf besar/kecil tercampur melanggar spesifikasi BIP-173/BIP-350.',
        en: 'Mixed-case string violates BIP-173 / BIP-350 specification.',
      });
    }

    let decodedBech32: { prefix: string; words: number[] } | undefined;
    let usedEncoding: 'bech32' | 'bech32m' | null = null;
    try {
      decodedBech32 = bech32.decode(lower);
      usedEncoding = 'bech32';
    } catch {
      try {
        decodedBech32 = bech32m.decode(lower);
        usedEncoding = 'bech32m';
      } catch {
        return invalidResult('bitcoin', 'Bitcoin Bech32 / Bech32m', {
          id: 'Checksum Bech32 / Bech32m tidak valid.',
          en: 'Invalid Bech32 / Bech32m checksum.',
        });
      }
    }

    const witnessVersion = decodedBech32.words[0];
    if (witnessVersion > 16) {
      return invalidResult('bitcoin', 'Bitcoin SegWit', {
        id: `Witness version v${witnessVersion} di luar rentang BIP-141/350 (0..16).`,
        en: `Witness version v${witnessVersion} is outside valid BIP-141/350 range (0..16).`,
      });
    }
    if (witnessVersion === 0 && usedEncoding !== 'bech32') {
      return invalidResult('bitcoin', 'Bitcoin SegWit v0', {
        id: 'Witness v0 wajib menggunakan encoding Bech32 (bukan Bech32m).',
        en: 'Witness v0 must use Bech32 encoding (not Bech32m).',
      });
    }
    if (witnessVersion > 0 && usedEncoding !== 'bech32m') {
      return invalidResult('bitcoin', 'Bitcoin SegWit v1+', {
        id: 'Witness v1+ wajib menggunakan encoding Bech32m (BIP-350).',
        en: 'Witness v1+ must use Bech32m encoding (BIP-350).',
      });
    }

    let program: Uint8Array;
    try {
      program = bech32.fromWords(decodedBech32.words.slice(1));
    } catch {
      return invalidResult('bitcoin', 'Bitcoin SegWit', {
        id: 'Padding bit program witness tidak valid.',
        en: 'Invalid witness program bit padding.',
      });
    }

    const networkLabel =
      decodedBech32.prefix === 'bc'
        ? 'Mainnet'
        : decodedBech32.prefix === 'tb'
          ? 'Testnet'
          : 'Regtest';

    if (witnessVersion === 1 && program.length === 32) {
      let validCurveX = false;
      try {
        schnorr.utils.lift_x(bytesToBigInt(program));
        validCurveX = true;
      } catch {
        validCurveX = false;
      }

      return {
        valid: true,
        ecosystem: 'bitcoin',
        formatName: `Bitcoin Taproot (P2TR • Witness v1 • ${networkLabel})`,
        riskLevel: 'quantum_exposed',
        riskBadge: {
          id: 'TEREKSPOS AT-REST (Shor Vulnerable)',
          en: 'EXPOSED AT-REST (Shor Vulnerable)',
        },
        primitive: 'BIP-340 Schnorr over secp256k1 (32-byte x-only pubkey)',
        mathProblem: 'ECDLP on secp256k1 (Broken by Shor in poly time)',
        classicalBits: 128,
        quantumBits: 0,
        pubkeyExposedAtRest: true,
        checksumStatus: {
          checked: true,
          valid: validCurveX,
          detail: validCurveX
            ? {
                id: 'Bech32m valid & koordinat x-only valid di kurva secp256k1.',
                en: 'Valid Bech32m checksum & x-only point lies on secp256k1.',
              }
            : {
                id: 'Checksum Bech32m valid, namun x bukan koordinat titik kurva valid.',
                en: 'Bech32m checksum valid, though x does not lift to a secp256k1 point.',
              },
        },
        attackVectors: [
          {
            id: 'Witness program Taproot menyimpan tweaked public key 32-byte secara telanjang di dalam scriptPubKey — tanpa perlindungan HASH160.',
            en: 'Taproot witness program embeds the 32-byte tweaked public key directly in scriptPubKey — no HASH160 shielding.',
          },
          {
            id: 'Begitu UTXO Taproot dibuat, siapa pun di blockchain dapat membaca Qx dan menjalankan Shor ECDLP untuk merekonstruksi kunci privat saat CRQC tersedia.',
            en: 'Once funded, Qx is permanently readable on-chain; a CRQC running Shor ECDLP can target key-path spending without waiting for a spend.',
          },
        ],
        mitigations: [
          {
            id: 'Untuk penyimpanan dingin (cold storage) jangka panjang sebelum hard-fork PQC, SegWit v0 single-use (bc1q...) menyembunyikan pubkey di balik HASH160.',
            en: 'For long-term pre-PQC cold storage, fresh single-use SegWit v0 (bc1q...) keeps the pubkey hidden behind HASH160.',
          },
          {
            id: 'Ikuti proposal migrasi Bitcoin PQC (seperti BIP-360 P2QRH / Pay-to-Quantum-Resistant-Hash) yang memisahkan key-path klasik rentan kuantum.',
            en: 'Track Bitcoin PQC proposals (e.g., BIP-360 P2QRH) removing quantum-vulnerable key-path spends.',
          },
        ],
        explanation: {
          id: 'Taproot (bc1p...) sangat efisien dan menjaga privasi multisig di era klasik, tetapi trade-off-nya adalah menyematkan public key x-only 32-byte langsung di alamat agar mendukung key-path spending.',
          en: 'Taproot (bc1p...) optimizes classical privacy and fee efficiency via key-path spending, at the trade-off of embedding the tweaked 32-byte x-only public key directly in the address.',
        },
        details: [
          { label: { id: 'Encoding', en: 'Encoding' }, value: 'Bech32m (BIP-350)' },
          { label: { id: 'Witness Version', en: 'Witness Version' }, value: `v${witnessVersion}` },
          {
            label: { id: 'Tweaked x-only Pubkey (32B)', en: 'Tweaked x-only Pubkey (32B)' },
            value: `0x${bytesToHex(program)}`,
            mono: true,
          },
        ],
        rawBytesHex: bytesToHex(program),
        supportsLiveLookup: networkLabel === 'Mainnet' || networkLabel === 'Testnet',
        liveLookupTarget: { kind: 'btc_mempool', identifier: lower },
      };
    }

    if (witnessVersion === 0 && (program.length === 20 || program.length === 32)) {
      const isP2wpkh = program.length === 20;
      return {
        valid: true,
        ecosystem: 'bitcoin',
        formatName: isP2wpkh
          ? `Bitcoin Native SegWit (P2WPKH • ${networkLabel})`
          : `Bitcoin SegWit Script Hash (P2WSH • ${networkLabel})`,
        riskLevel: 'conditional',
        riskBadge: {
          id: 'TERLINDUNGI HASH (Rentan Hanya In-Transit / Reuse)',
          en: 'HASH-SHIELDED (In-Transit / Reuse Risk Only)',
        },
        primitive: isP2wpkh
          ? 'ECDSA secp256k1 + HASH160 = RIPEMD160(SHA256(pk))'
          : 'Bitcoin Script + SHA-256 (32-byte script hash)',
        mathProblem: isP2wpkh
          ? 'RIPEMD160/SHA256 Preimage (At-Rest) → ECDLP saat Spend'
          : 'SHA-256 Preimage (At-Rest) → Script Pubkeys saat Spend',
        classicalBits: isP2wpkh ? 128 : 128,
        quantumBits: isP2wpkh ? 80 : 128,
        pubkeyExposedAtRest: false,
        checksumStatus: {
          checked: true,
          valid: true,
          detail: {
            id: `Bech32 checksum valid (${program.length}-byte witness program).`,
            en: `Valid Bech32 checksum (${program.length}-byte witness program).`,
          },
        },
        attackVectors: [
          {
            id: 'Selama UTXO di alamat ini BELUM pernah dibelanjakan (unspent & no address reuse), public key tidak tercatat di blockchain — penyerang kuantum tidak punya titik kurva untuk diserang.',
            en: 'As long as funds remain unspent with zero address reuse, no raw public key exists on-chain for Shor to target.',
          },
          {
            id: 'RISIKO IN-TRANSIT & REUSE: Saat Anda menyiarkan transaksi keluar ke mempool (~10 menit sebelum konfirmasi), public key masuk witness. Jika alamat dipakai ulang, pubkey terekspos selamanya.',
            en: 'IN-TRANSIT & REUSE RISK: Broadcasting a spend reveals the public key in witness data (~10 min mempool window). Reusing the address leaves the pubkey exposed forever.',
          },
        ],
        mitigations: [
          {
            id: 'Jangan pernah memakai ulang alamat SegWit (satu alamat = satu kali terima, lalu sapu bersih ke alamat baru saat spend).',
            en: 'Never reuse SegWit addresses — sweep full UTXOs to fresh addresses upon spending.',
          },
          {
            id: 'Cek tombol lookup publik di bawah untuk memastikan alamat ini belum memiliki transaksi keluar (spent_txo_count = 0).',
            en: 'Use the optional public lookup below to confirm zero outgoing spends (spent_txo_count = 0).',
          },
        ],
        explanation: {
          id: isP2wpkh
            ? 'Alamat P2WPKH hanya mempublikasikan HASH160 20-byte (160-bit) dari public key. Untuk memulihkan pubkey secara at-rest, penyerang harus memecahkan preimage hash terlebih dahulu (Grover ~2^80 operasi, bukan Shor).'
            : 'Alamat P2WSH mempublikasikan SHA-256 32-byte dari witness script (umum untuk multisig). Keamanan preimage pasca-kuantumnya ~128-bit selama belum pernah dibelanjakan.',
          en: isP2wpkh
            ? 'P2WPKH publishes only the 20-byte HASH160 of the public key. Breaking it at rest requires hash preimage inversion (~2^80 Grover steps), not Shor.'
            : 'P2WSH commits to a 32-byte SHA-256 witness script hash, providing ~128-bit Grover preimage security while unspent.',
        },
        details: [
          { label: { id: 'Encoding', en: 'Encoding' }, value: 'Bech32 (BIP-173)' },
          {
            label: {
              id: isP2wpkh ? 'HASH160 (20B)' : 'Witness Script SHA-256 (32B)',
              en: isP2wpkh ? 'HASH160 (20B)' : 'Witness Script SHA-256 (32B)',
            },
            value: `0x${bytesToHex(program)}`,
            mono: true,
          },
        ],
        rawBytesHex: bytesToHex(program),
        supportsLiveLookup: networkLabel === 'Mainnet' || networkLabel === 'Testnet',
        liveLookupTarget: { kind: 'btc_mempool', identifier: lower },
      };
    }
  }

  // 2. Base58Check (Legacy P2PKH 1... / P2SH 3...)
  if (/^[13mn2][1-9A-HJ-NP-Za-km-z]{24,35}$/.test(trimmed)) {
    let decoded: Uint8Array;
    try {
      decoded = base58checkSha256.decode(trimmed);
    } catch {
      return null; // Might be Solana or invalid Base58Check; let Solana parser inspect if 32 bytes
    }

    if (decoded.length !== 21) return null;
    const version = decoded[0];
    const hash20 = decoded.subarray(1);
    const isP2pkh = version === 0x00 || version === 0x6f;
    const isP2sh = version === 0x05 || version === 0xc4;
    if (!isP2pkh && !isP2sh) return null;

    const networkLabel = version === 0x00 || version === 0x05 ? 'Mainnet' : 'Testnet';

    return {
      valid: true,
      ecosystem: 'bitcoin',
      formatName: isP2pkh
        ? `Bitcoin Legacy P2PKH (${networkLabel})`
        : `Bitcoin Script Hash P2SH (${networkLabel})`,
      riskLevel: 'conditional',
      riskBadge: {
        id: 'TERLINDUNGI HASH160 (Jika Belum Pernah Spend)',
        en: 'HASH160-SHIELDED (If Never Spent)',
      },
      primitive: isP2pkh
        ? 'ECDSA secp256k1 + HASH160 (RIPEMD160(SHA256(pk)))'
        : 'Script Hash + HASH160 (BIP-16)',
      mathProblem: 'HASH160 Preimage (At-Rest) → ECDLP saat Spend',
      classicalBits: 128,
      quantumBits: 80,
      pubkeyExposedAtRest: false,
      checksumStatus: {
        checked: true,
        valid: true,
        detail: {
          id: `Base58Check double-SHA256 checksum valid (version 0x${version.toString(16).padStart(2, '0')}).`,
          en: `Valid Base58Check double-SHA256 checksum (version 0x${version.toString(16).padStart(2, '0')}).`,
        },
      },
      attackVectors: [
        {
          id: 'Selama belum pernah membelanjakan output (spent_txo_count = 0), public key tersembunyi di balik HASH160.',
          en: 'While unspent (spent_txo_count = 0), the raw secp256k1 public key remains hidden behind HASH160.',
        },
        {
          id: 'Begitu ada 1 transaksi keluar, scriptSig mencatat public key asli selamanya di blockchain — sangat berbahaya jika alamat dipakai ulang.',
          en: 'Any outgoing spend permanently publishes the public key in scriptSig — reusing legacy addresses exposes funds permanently.',
        },
      ],
      mitigations: [
        {
          id: 'Hindari pemakaian ulang alamat (address reuse); pindahkan sisa dana ke SegWit v0 fresh atau standar PQC di masa depan.',
          en: 'Avoid address reuse; migrate change/cold funds to fresh SegWit v0 or future PQC outputs.',
        },
      ],
      explanation: {
        id: 'Alamat Bitcoin Legacy (1...) dan P2SH (3...) berkomitmen pada 20-byte HASH160. Perhatikan bahwa alamat lama yang pernah dipakai menerima sekaligus mengirim sudah kehilangan perlindungan hash ini.',
        en: 'Bitcoin Legacy (1...) and P2SH (3...) addresses commit to a 20-byte HASH160 digest. Any previously spent address has already leaked its public key or script.',
      },
      details: [
        { label: { id: 'Encoding', en: 'Encoding' }, value: 'Base58Check (Double SHA-256)' },
        {
          label: { id: 'Version Byte', en: 'Version Byte' },
          value: `0x${version.toString(16).padStart(2, '0')}`,
          mono: true,
        },
        { label: { id: 'HASH160 (20B)', en: 'HASH160 (20B)' }, value: `0x${bytesToHex(hash20)}`, mono: true },
      ],
      rawBytesHex: bytesToHex(hash20),
      supportsLiveLookup: true,
      liveLookupTarget: { kind: 'btc_mempool', identifier: trimmed },
    };
  }

  return null;
}

function tryParseEvm(trimmed: string): AuditResult | null {
  if (!/^0x[0-9a-fA-F]{40}$/.test(trimmed)) {
    return null;
  }

  const rawBody = trimmed.slice(2);
  const expectedEip55 = computeEip55Address(rawBody);
  const isAllLower = rawBody === rawBody.toLowerCase();
  const isAllUpper = rawBody === rawBody.toUpperCase();
  const isMixed = !isAllLower && !isAllUpper;
  const checksumValid = !isMixed || trimmed === expectedEip55;

  const addrBytes = hexToBytes(rawBody.toLowerCase());

  return {
    valid: checksumValid,
    ecosystem: 'evm',
    formatName: 'Ethereum / EVM Address (20-Byte Keccak-256 Tail)',
    riskLevel: checksumValid ? 'conditional' : 'quantum_exposed',
    riskBadge: checksumValid
      ? {
          id: 'TERLINDUNGI HASH JIKA NONCE = 0 (AA Upgradeable)',
          en: 'HASH-SHIELDED IF NONCE = 0 (AA Upgradeable)',
        }
      : {
          id: 'CHECKSUM EIP-55 TIDAK VALID',
          en: 'INVALID EIP-55 CHECKSUM',
        },
    primitive: 'secp256k1 ECDSA (v,r,s → ecrecover) + Keccak-256[12..32]',
    mathProblem: 'Keccak-256 Preimage (Nonce 0) → ECDLP via ecrecover (Nonce > 0)',
    classicalBits: 128,
    quantumBits: 80,
    pubkeyExposedAtRest: false,
    checksumStatus: {
      checked: true,
      valid: checksumValid,
      detail: isMixed
        ? checksumValid
          ? {
              id: 'Checksum EIP-55 (Keccak-256 mixed-case) valid.',
              en: 'Valid EIP-55 mixed-case Keccak-256 checksum.',
            }
          : {
              id: `Checksum EIP-55 GAGAL! Seharusnya: ${expectedEip55}`,
              en: `EIP-55 checksum FAILED! Expected: ${expectedEip55}`,
            }
        : {
            id: `Tidak ber-checksum (all-${isAllLower ? 'lowercase' : 'uppercase'}). Bentuk EIP-55: ${expectedEip55}`,
            en: `Unchecksummed input. Canonical EIP-55 form: ${expectedEip55}`,
          },
    },
    attackVectors: [
      {
        id: 'EVM tidak pernah menyimpan public key di state jika nonce = 0. Namun begitu Anda mengirim 1 transaksi keluar (nonce ≥ 1), signature (v,r,s) memungkinkan siapa pun memulihkan public key via ecrecover().',
        en: 'At nonce = 0, the secp256k1 public key is hidden behind Keccak-256. After 1 outgoing tx (nonce ≥ 1), anyone can recover the full public key via ecrecover().',
      },
      {
        id: 'Di Ethereum, memindahkan dana ke alamat baru saja tidak cukup jika alamat lama terus menerima airdrop/DeFi permissions yang disetujui secara historis.',
        en: 'In DeFi, legacy EOA approvals and smart-contract bindings make rotating addresses harder without Account Abstraction.',
      },
    ],
    mitigations: [
      {
        id: 'Gunakan Smart Account / Account Abstraction (ERC-4337 atau EIP-7702) yang memisahkan alamat akun dari skema tanda tangan — sehingga verifier dapat di-upgrade ke Passkey atau Lattice PQC.',
        en: 'Adopt Account Abstraction (ERC-4337 / EIP-7702) to decouple your account address from ECDSA and enable upgradable PQC/Passkey validators.',
      },
      {
        id: 'Klik Cek Status On-Chain di bawah untuk melihat apakah alamat ini sudah punya nonce > 0 atau merupakan Smart Contract.',
        en: 'Use the optional public RPC check below to see if nonce > 0 (pubkey exposed) or if this is already a Smart Contract.',
      },
    ],
    explanation: {
      id: 'Alamat EVM adalah 20 byte terakhir dari Keccak-256(uncompressed_pubkey). Berbeda dari Bitcoin P2WPKH, pola akun EVM mendorong pemakaian ulang alamat (account-based model), sehingga hampir semua wallet EVM aktif sudah terekspos public key-nya melalui riwayat transaksi.',
      en: 'An EVM address is the last 20 bytes of Keccak-256(uncompressed_pubkey). Because Ethereum uses an account-based model rather than fresh UTXO change addresses, almost every active EOA has already exposed its public key via historical ecrecover.',
    },
    details: [
      { label: { id: 'Canonical EIP-55', en: 'Canonical EIP-55' }, value: expectedEip55, mono: true },
      { label: { id: 'Address Bytes (20B)', en: 'Address Bytes (20B)' }, value: `0x${bytesToHex(addrBytes)}`, mono: true },
    ],
    rawBytesHex: bytesToHex(addrBytes),
    supportsLiveLookup: checksumValid,
    liveLookupTarget: { kind: 'evm_rpc', identifier: expectedEip55 },
  };
}

function tryParseSolanaOrBase58Pubkey(trimmed: string): AuditResult | null {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(trimmed)) {
    return null;
  }

  let bytes: Uint8Array;
  try {
    bytes = base58.decode(trimmed);
  } catch {
    return null;
  }

  if (bytes.length !== 32) {
    return null;
  }

  // Test if bytes decode to a valid point on Edwards25519 curve (Solana wallet) vs off-curve (PDA)
  const onCurveStrict = ed25519.utils.isValidPublicKey(bytes, false);

  return {
    valid: true,
    ecosystem: 'solana',
    formatName: onCurveStrict
      ? 'Solana / Ed25519 Wallet Public Key (On-Curve)'
      : 'Solana Program Derived Address / PDA (Off-Curve)',
    riskLevel: onCurveStrict ? 'quantum_exposed' : 'quantum_safe',
    riskBadge: onCurveStrict
      ? {
          id: 'TEREKSPOS AT-REST SEJAK HARI KE-1',
          en: 'EXPOSED AT-REST FROM DAY 1',
        }
      : {
          id: 'OFF-CURVE PDA (Tanpa Private Key)',
          en: 'OFF-CURVE PDA (No Private Key)',
        },
    primitive: onCurveStrict
      ? 'Ed25519 (Twisted Edwards Curve25519, RFC 8032)'
      : 'SHA-256("ProgramDerivedAddress" + seeds + bump + programId)',
    mathProblem: onCurveStrict
      ? 'ECDLP on Curve25519 (Broken by Shor)'
      : 'Hash Preimage / Collision (No Curve Secret Exists)',
    classicalBits: 128,
    quantumBits: onCurveStrict ? 0 : 128,
    pubkeyExposedAtRest: onCurveStrict,
    checksumStatus: {
      checked: true,
      valid: true,
      detail: onCurveStrict
        ? {
            id: 'Base58 32-byte valid & titik terkonfirmasi berada di atas kurva Ed25519 (on-curve).',
            en: 'Valid 32-byte Base58 & point confirmed ON the Ed25519 curve.',
          }
        : {
            id: 'Base58 32-byte valid & berada DI LUAR kurva Ed25519 (off-curve PDA).',
            en: 'Valid 32-byte Base58 & mathematically OFF the Ed25519 curve (PDA).',
          },
    },
    attackVectors: onCurveStrict
      ? [
          {
            id: 'Di Solana (dan umumnya ekosistem Ed25519 seperti Sui/Aptos/Near/TON/Cosmos), alamat wallet ADALAH raw public key 32-byte tanpa hashing tambahan.',
            en: 'In Solana (and most Ed25519 chains), the wallet address IS the raw 32-byte public key — zero hash shielding even at 0 transactions.',
          },
          {
            id: 'Semua saldo di wallet on-curve dapat langsung ditargetkan oleh Shor ECDLP begitu CRQC muncul, tanpa menunggu pemilik melakukan transaksi keluar.',
            en: 'All balances on an on-curve wallet are directly targetable by Shor ECDLP once a CRQC exists, even for cold wallets that never sent a tx.',
          },
        ]
      : [
          {
            id: 'PDA tidak memiliki private key sama sekali — PDA hanya bisa menandatangani instruksi secara deterministik oleh Smart Contract/Program pemiliknya.',
            en: 'A PDA has no private key at all; only its owning on-chain Program can sign for it via invoke_signed.',
          },
          {
            id: 'Risiko kuantum tidak berasal dari PDA itu sendiri, melainkan dari signer authority (EOA / multisig) yang mengontrol program tersebut.',
            en: 'Quantum exposure lies not in the PDA itself, but in the on-curve authority keypairs allowed to invoke the program.',
          },
        ],
    mitigations: onCurveStrict
      ? [
          {
            id: 'Gunakan arsitektur vault berbasis Program/Multisig yang siap bermigrasi ke verifikator hash-based atau lattice PQC via precompile/BPF.',
            en: 'Hold treasury assets in program-controlled vaults/multisigs able to upgrade signature verification to PQC.',
          },
        ]
      : [
          {
            id: 'Pastikan otoritas upgrade & signer transaksi yang memicu PDA juga dimigrasikan saat standar PQC aktif.',
            en: 'Ensure the authority signers and upgrade keys controlling the program migrate to PQC schemes when available.',
          },
        ],
    explanation: onCurveStrict
      ? {
          id: 'Tidak seperti alamat Bitcoin Legacy/SegWit atau Ethereum yang melakukan hashing pada kunci publik, alamat Solana Base58 langsung mengekspos 32-byte compressed point Ed25519.',
          en: 'Unlike Bitcoin Legacy/SegWit or Ethereum addresses that hash the public key, a Solana Base58 address directly exposes the raw 32-byte Ed25519 compressed curve point.',
        }
      : {
          id: 'Solana memverifikasi titik off-curve pada saat derivasi PDA (findProgramAddressSync) agar secara matematis mustahil ada kunci privat Ed25519 yang cocok dengan alamat tersebut.',
          en: 'Solana enforces an off-curve point check during PDA derivation (findProgramAddressSync) so it is mathematically impossible for any Ed25519 private key to exist for this address.',
        },
    details: [
      { label: { id: 'Encoding', en: 'Encoding' }, value: 'Base58 (No built-in checksum)' },
      { label: { id: 'Curve Check', en: 'Curve Check' }, value: onCurveStrict ? 'ON-CURVE (Ed25519)' : 'OFF-CURVE (PDA)' },
      { label: { id: 'Raw Bytes (32B)', en: 'Raw Bytes (32B)' }, value: `0x${bytesToHex(bytes)}`, mono: true },
    ],
    rawBytesHex: bytesToHex(bytes),
    supportsLiveLookup: false,
  };
}

function tryParseJwt(trimmed: string): AuditResult | null {
  const parts = trimmed.split('.');
  if (parts.length !== 3) return null;
  if (!parts.every((p, idx) => (idx < 2 ? p.length > 0 : true) && /^[A-Za-z0-9_-]*$/.test(p))) {
    return null;
  }

  let headerJson: Record<string, unknown>;
  let payloadJson: Record<string, unknown>;
  try {
    headerJson = JSON.parse(textDecoder.decode(base64urlnopad.decode(parts[0])));
    payloadJson = JSON.parse(textDecoder.decode(base64urlnopad.decode(parts[1])));
  } catch {
    return null;
  }

  const alg = typeof headerJson.alg === 'string' ? headerJson.alg : 'UNKNOWN';
  const upperAlg = alg.toUpperCase();

  let riskLevel: AuditResult['riskLevel'] = 'quantum_exposed';
  let primitive = `JWT Signature (${alg})`;
  let mathProblem = 'Asymmetric ECDLP / Integer Factorization';
  let classicalBits = 128;
  let quantumBits = 0;

  if (upperAlg === 'NONE') {
    riskLevel = 'quantum_exposed';
    primitive = 'Unsigned JWT (alg=none)';
    mathProblem = 'CRITICAL CLASSICAL BUG — Zero Cryptographic Authentication';
    classicalBits = 0;
    quantumBits = 0;
  } else if (upperAlg.startsWith('HS')) {
    const bits = upperAlg === 'HS512' ? 256 : upperAlg === 'HS384' ? 192 : 128;
    riskLevel = 'quantum_safe';
    primitive = `Symmetric HMAC-${upperAlg.replace('HS', 'SHA')}`;
    mathProblem = 'HMAC Key Recovery (Grover Quadratic Speedup Only)';
    classicalBits = bits * 2;
    quantumBits = bits;
  } else if (upperAlg.startsWith('RS') || upperAlg.startsWith('PS')) {
    primitive = `RSA (${upperAlg}) PKCS#1 / PSS`;
    mathProblem = 'Integer Factorization (Broken by Shor)';
    classicalBits = 112;
    quantumBits = 0;
  } else if (upperAlg.startsWith('ES') || upperAlg === 'EDDSA') {
    primitive = upperAlg === 'EDDSA' ? 'EdDSA (Ed25519 / Ed448)' : `ECDSA (${upperAlg})`;
    mathProblem = 'ECDLP (Broken by Shor)';
    classicalBits = 128;
    quantumBits = 0;
  } else if (upperAlg.includes('ML-DSA') || upperAlg.includes('DILITHIUM')) {
    riskLevel = 'quantum_safe';
    primitive = `Post-Quantum JWT (${alg})`;
    mathProblem = 'Module-LWE / Module-SIS';
    classicalBits = 192;
    quantumBits = 192;
  }

  const sigBytes = parts[2] ? base64urlnopad.decode(parts[2]) : new Uint8Array(0);
  const details: AuditDetailRow[] = [
    { label: { id: 'Algoritma (alg)', en: 'Algorithm (alg)' }, value: alg, mono: true },
    {
      label: { id: 'Tipe (typ)', en: 'Type (typ)' },
      value: typeof headerJson.typ === 'string' ? headerJson.typ : 'JWT',
      mono: true,
    },
    { label: { id: 'Ukuran Signature', en: 'Signature Size' }, value: `${sigBytes.length} bytes` },
    {
      label: { id: 'Header JSON', en: 'Header JSON' },
      value: JSON.stringify(headerJson),
      mono: true,
    },
    {
      label: { id: 'Payload Preview', en: 'Payload Preview' },
      value: JSON.stringify(payloadJson),
      mono: true,
    },
  ];

  const isHmac = upperAlg.startsWith('HS');
  const isNone = upperAlg === 'NONE';

  return {
    valid: !isNone,
    ecosystem: 'jwt',
    formatName: `JSON Web Token (JWT • ${alg})`,
    riskLevel,
    riskBadge: isNone
      ? { id: 'KRITIS — TANPA TANDA TANGAN', en: 'CRITICAL — UNSIGNED TOKEN' }
      : riskLevel === 'quantum_safe'
        ? { id: 'TAHAN KUANTUM (Simetris / PQC)', en: 'QUANTUM-RESISTANT (Symmetric / PQC)' }
        : { id: 'ASIMETRIS KLASIK (Rentan Pemalsuan Shor)', en: 'CLASSICAL ASYMMETRIC (Shor Forgery Risk)' },
    primitive,
    mathProblem,
    classicalBits,
    quantumBits,
    pubkeyExposedAtRest: !isHmac && !isNone,
    checksumStatus: {
      checked: true,
      valid: !isNone,
      detail: isNone
        ? {
            id: 'Header menggunakan alg="none"! Token dapat dipalsukan tanpa kunci apa pun.',
            en: 'Header uses alg="none"! Token can be forged without any key.',
          }
        : {
            id: `Struktur JWT 3-segmen valid (Header, Payload, Signature ${sigBytes.length}B).`,
            en: `Valid 3-segment JWT structure (Header, Payload, ${sigBytes.length}B Signature).`,
          },
    },
    attackVectors: isHmac
      ? [
          {
            id: 'HS256/HS512 tidak rentan terhadap algoritma Shor karena berbasis simetris HMAC-SHA2. Namun jika token berumur panjang dan secret-nya lemah, brute-force offline tetap mengancam.',
            en: 'HS256/HS512 resists Shor because it uses symmetric HMAC-SHA2; however, short-lived tokens rely on keeping the shared secret high-entropy (≥ 256-bit).',
          },
        ]
      : [
          {
            id: 'Pada token asimetris (RS256/ES256/EdDSA), jika public key/JWKS server bocor atau dipublikasikan (OIDC /.well-known/jwks.json), CRQC dapat memalsukan token admin baru secara offline.',
            en: 'For asymmetric JWTs (RS256/ES256/EdDSA), public JWKS endpoints allow a CRQC to forge arbitrary admin tokens once Shor runs against the public key.',
          },
          {
            id: 'Catatan penting: JWT standar HANYA ditandatangani (JWS), bukan dienkripsi — klaim di payload selalu terbaca siapa pun tanpa komputer kuantum! Untuk kerahasiaan jangka panjang terhadap HNDL, gunakan JWE dengan ML-KEM.',
            en: 'Note: Standard JWS JWTs are signed, NOT encrypted — payloads are readable today! Protect confidential tokens against HNDL with JWE + PQC KEM.',
          },
        ],
    mitigations: isHmac
      ? [
          {
            id: 'Pastikan secret key HMAC minimal 256-bit acak (HS256/HS512) serta rotasi kunci berkala.',
            en: 'Use ≥ 256-bit random HMAC secrets and rotate keys regularly.',
          },
        ]
      : [
          {
            id: 'Batasi masa berlaku JWT (exp singkat) agar pemalsuan pasif tidak bernilai, atau gunakan HMAC-SHA256 internal / migrasi JWS ke ML-DSA-65 (FIPS 204) saat spesifikasi JOSE PQC final.',
            en: 'Keep token TTL short, prefer symmetric HMAC for single-issuer backends, or migrate OIDC JWKS to ML-DSA-65 (FIPS 204).',
          },
        ],
    explanation: {
      id: isHmac
        ? 'Token ini menggunakan HMAC simetris, sehingga hanya terdampak pengurangan akar kuadrat Grover (tetap aman selama kunci cukup panjang). Tidak ada public key asimetris yang bisa diserang Shor.'
        : 'JWT berbasis RSA/ECDSA/EdDSA sangat nyaman untuk verifikasi terdistribusi via JWKS publik, tetapi eksposur public key di endpoint OIDC menjadikannya target pemalsuan Shor di era CRQC.',
      en: isHmac
        ? 'This JWT uses symmetric HMAC, affected only by Grover’s quadratic speedup and completely immune to Shor’s algorithm.'
        : 'Asymmetric JWTs simplify distributed OIDC verification via public JWKS, but exposing the public key opens token forgery to Shor once CRQCs arrive.',
    },
    details,
    rawBytesHex: bytesToHex(sigBytes),
    supportsLiveLookup: false,
  };
}

function tryParseSsh(trimmed: string): AuditResult | null {
  const sshMatch = trimmed.match(
    /^(ssh-rsa|ssh-ed25519|ecdsa-sha2-nistp256|ecdsa-sha2-nistp384|ecdsa-sha2-nistp521|sk-ssh-ed25519@openssh\.com|sk-ecdsa-sha2-nistp256@openssh\.com)\s+([A-Za-z0-9+/=]+)(?:\s+(.*))?$/
  );
  if (!sshMatch) return null;

  const [, keyType, base64Body, comment] = sshMatch;
  let blob: Uint8Array;
  let fields: Uint8Array[];
  try {
    blob = base64.decode(base64Body);
    fields = parseSshWireFields(blob);
  } catch {
    return invalidResult('ssh', `OpenSSH Public Key (${keyType})`, {
      id: 'Blob Base64 atau framing panjang biner RFC 4253 tidak valid.',
      en: 'Invalid Base64 or RFC 4253 binary wire length framing.',
    });
  }

  const wireType = textDecoder.decode(fields[0]);
  if (wireType !== keyType) {
    return invalidResult('ssh', `OpenSSH Public Key (${keyType})`, {
      id: `Header teks (${keyType}) tidak cocok dengan tipe biner (${wireType}).`,
      en: `Text header (${keyType}) mismatches binary wire type (${wireType}).`,
    });
  }

  const details: AuditDetailRow[] = [
    { label: { id: 'Tipe Kunci Wire', en: 'Wire Key Type' }, value: wireType, mono: true },
  ];
  let primitive = wireType;
  let mathProblem = 'ECDLP (Broken by Shor)';
  let classicalBits = 128;
  let curveValid = true;

  if (keyType === 'ssh-rsa' && fields.length >= 3) {
    const exponent = bytesToBigInt(fields[1]);
    const modulusBits = mpintBitLength(fields[2]);
    primitive = `RSA-${modulusBits} (Public Exponent e=${exponent.toString()})`;
    mathProblem = 'Integer Factorization (Broken by Shor)';
    classicalBits = modulusBits >= 3072 ? 128 : modulusBits >= 2048 ? 112 : 80;
    details.push({
      label: { id: 'Modulus RSA', en: 'RSA Modulus' },
      value: `${modulusBits} bits`,
    });
    details.push({
      label: { id: 'Eksponen Publik (e)', en: 'Public Exponent (e)' },
      value: exponent.toString(),
      mono: true,
    });
  } else if (keyType === 'ssh-ed25519' && fields.length >= 2) {
    const pkBytes = fields[1];
    curveValid = pkBytes.length === 32 && ed25519.utils.isValidPublicKey(pkBytes, false);
    primitive = 'Ed25519 (Curve25519 EdDSA)';
    details.push({
      label: { id: 'Pubkey Ed25519 (32B)', en: 'Ed25519 Pubkey (32B)' },
      value: `0x${bytesToHex(pkBytes)}`,
      mono: true,
    });
  } else if (keyType === 'ecdsa-sha2-nistp256' && fields.length >= 3) {
    const curveName = textDecoder.decode(fields[1]);
    const pointBytes = fields[2];
    curveValid = p256.utils.isValidPublicKey(pointBytes, false);
    primitive = `ECDSA NIST P-256 (${curveName})`;
    details.push({ label: { id: 'Kurva', en: 'Curve' }, value: curveName, mono: true });
    details.push({
      label: { id: 'Uncompressed Point', en: 'Uncompressed Point' },
      value: `${pointBytes.length} bytes`,
    });
  }

  if (comment) {
    details.push({ label: { id: 'Komentar', en: 'Comment' }, value: comment });
  }

  const fingerprintBytes = sha256(blob);
  details.push({
    label: { id: 'SHA256 Fingerprint', en: 'SHA256 Fingerprint' },
    value: `SHA256:${base64.encode(fingerprintBytes).replace(/=+$/, '')}`,
    mono: true,
  });

  return {
    valid: curveValid,
    ecosystem: 'ssh',
    formatName: `OpenSSH Public Key (${keyType})`,
    riskLevel: 'quantum_exposed',
    riskBadge: {
      id: 'IDENTITAS KLASIK (Shor Vulnerable)',
      en: 'CLASSICAL IDENTITY (Shor Vulnerable)',
    },
    primitive,
    mathProblem,
    classicalBits,
    quantumBits: 0,
    pubkeyExposedAtRest: true,
    checksumStatus: {
      checked: true,
      valid: curveValid,
      detail: curveValid
        ? {
            id: 'Format biner RFC 4253 terurai sempurna & titik/parameter valid.',
            en: 'RFC 4253 binary wire format decoded cleanly & curve/key parameters verified.',
          }
        : {
            id: 'Struktur SSH terbaca, namun titik kurva tidak valid.',
            en: 'SSH structure decoded, but underlying curve point is invalid.',
          },
    },
    attackVectors: [
      {
        id: 'Kunci publik SSH biasanya dipublikasikan terbuka di GitHub/authorized_keys, memungkinkan penyerang kuantum kelak memalsukan autentikasi identitas Anda.',
        en: 'SSH public keys are routinely published on GitHub/authorized_keys, allowing a future CRQC to recover the private key and impersonate your identity.',
      },
      {
        id: 'Catat perbedaan: Sesi lalu-lintas SSH (transport encryption) sudah bisa dilindungi hari ini terhadap HNDL oleh OpenSSH 9.9+ dengan mlkem768x25519-sha256 KEX, sedangkan autentikasi kunci pengguna tetap klasik.',
        en: 'Important distinction: SSH session traffic can already be shielded from HNDL today via OpenSSH 9.9+ mlkem768x25519-sha256 KEX, while user identity keys remain classical.',
      },
    ],
    mitigations: [
      {
        id: 'Upgrade klien & server ke OpenSSH ≥ 9.9 dan pastikan KexAlgorithms mengaktifkan mlkem768x25519-sha256 untuk memblokir sadapan HNDL sekarang juga.',
        en: 'Upgrade to OpenSSH ≥ 9.9 with mlkem768x25519-sha256 KEX enabled to stop HNDL traffic harvesting today.',
      },
      {
        id: 'Untuk autentikasi, aktifkan hardware FIDO2 (sk-ssh-ed25519) sambil menunggu standardisasi sertifikat/kunci host PQC di OpenSSH.',
        en: 'Use hardware-backed FIDO2 keys and track OpenSSH post-quantum user-key extensions.',
      },
    ],
    explanation: {
      id: 'OpenSSH memisahkan Key Exchange (kerahasiaan lalu-lintas) dan Authentication (identitas). OpenSSH modern sudah mengadopsi hybrid PQC untuk KEX, namun file .pub RSA/ECDSA/Ed25519 tetap rentan terhadap serangan Shor jangka panjang.',
      en: 'OpenSSH decouples Key Exchange (session confidentiality) from Identity Auth. Modern OpenSSH already ships hybrid PQC KEX (mlkem768x25519), while classical .pub identity keys remain vulnerable to future Shor attacks.',
    },
    details,
    rawBytesHex: bytesToHex(blob),
    supportsLiveLookup: false,
  };
}

function tryParseRawHexPubkey(trimmed: string): AuditResult | null {
  const cleanHex = trimmed.startsWith('0x') ? trimmed.slice(2) : trimmed;
  if (!/^[0-9a-fA-F]+$/.test(cleanHex)) return null;

  // 33-byte or 65-byte SEC1 secp256k1 pubkey (e.g., Bitcoin legacy P2PK or recovered EVM pubkey)
  if ((cleanHex.length === 66 && (cleanHex.startsWith('02') || cleanHex.startsWith('03'))) ||
      (cleanHex.length === 130 && cleanHex.startsWith('04'))) {
    const bytes = hexToBytes(cleanHex);
    let validPoint = false;
    try {
      secp256k1.Point.fromBytes(bytes);
      validPoint = true;
    } catch {
      validPoint = false;
    }

    if (!validPoint) return null;

    const hash160 = ripemd160(sha256(bytes));
    const p2pkhAddr = base58checkSha256.encode(Uint8Array.from([0x00, ...hash160]));
    const uncompressed = secp256k1.Point.fromBytes(bytes).toBytes(false);
    const evmAddr = computeEip55Address(bytesToHex(keccak_256(uncompressed.subarray(1)).subarray(12)));

    return {
      valid: true,
      ecosystem: 'raw_pubkey',
      formatName: `Raw secp256k1 Public Key (${bytes.length === 33 ? 'Compressed' : 'Uncompressed'} P2PK)`,
      riskLevel: 'quantum_exposed',
      riskBadge: {
        id: 'RAW PUBKEY — TEREKSPOS LANGSUNG',
        en: 'RAW PUBKEY — DIRECTLY EXPOSED',
      },
      primitive: 'SEC1 secp256k1 Elliptic Curve Point',
      mathProblem: 'ECDLP on secp256k1 (Broken by Shor)',
      classicalBits: 128,
      quantumBits: 0,
      pubkeyExposedAtRest: true,
      checksumStatus: {
        checked: true,
        valid: true,
        detail: {
          id: 'Titik kurva secp256k1 terverifikasi valid secara matematis.',
          en: 'Point mathematically verified on curve secp256k1.',
        },
      },
      attackVectors: [
        {
          id: 'Public key mentah (seperti output P2PK era 2009 Bitcoin atau pubkey hasil ecrecover EVM) langsung memberi penyerang titik Q = k·G untuk dijalankan di algoritma Shor.',
          en: 'A raw SEC1 point (such as 2009 Bitcoin P2PK outputs or ecrecover output) hands an attacker Q = k·G directly for Shor ECDLP.',
        },
      ],
      mitigations: [
        {
          id: 'Jangan simpan aset pada skrip P2PK telanjang; pindahkan ke output yang melindungi kunci di balik hash atau skema PQC.',
          en: 'Do not hold long-term value in bare P2PK scripts; migrate to hash-shielded or PQC outputs.',
        },
      ],
      explanation: {
        id: 'KriptoLab tidak hanya memvalidasi titik kurva secp256k1-nya, tetapi juga langsung menurunkan alamat Bitcoin P2PKH dan alamat Ethereum EIP-55 yang berasal dari public key yang sama.',
        en: 'KriptoLab verified this secp256k1 curve point and derived both its Bitcoin P2PKH and Ethereum EIP-55 addresses from the exact same key.',
      },
      details: [
        { label: { id: 'Derived BTC P2PKH', en: 'Derived BTC P2PKH' }, value: p2pkhAddr, mono: true },
        { label: { id: 'Derived EVM EIP-55', en: 'Derived EVM EIP-55' }, value: evmAddr, mono: true },
        { label: { id: 'HASH160 (20B)', en: 'HASH160 (20B)' }, value: `0x${bytesToHex(hash160)}`, mono: true },
      ],
      rawBytesHex: cleanHex.toLowerCase(),
      supportsLiveLookup: false,
    };
  }

  return null;
}

function invalidResult(
  ecosystem: AuditResult['ecosystem'],
  formatName: string,
  detail: BilingualText
): AuditResult {
  return {
    valid: false,
    ecosystem,
    formatName,
    riskLevel: 'quantum_exposed',
    riskBadge: {
      id: 'FORMAT / CHECKSUM TIDAK VALID',
      en: 'INVALID FORMAT / CHECKSUM',
    },
    primitive: 'Unknown / Corrupted Artifact',
    mathProblem: 'Checksum / Syntax Verification Failed',
    classicalBits: 0,
    quantumBits: 0,
    pubkeyExposedAtRest: false,
    checksumStatus: {
      checked: true,
      valid: false,
      detail,
    },
    attackVectors: [
      {
        id: 'Artifak ini gagal melewati validasi checksum atau format struktur biner.',
        en: 'This artifact failed checksum or binary format validation.',
      },
    ],
    mitigations: [
      {
        id: 'Periksa kembali karakter input untuk menghindari salah ketik (typo) sebelum mengirim aset atau memverifikasi kredensial.',
        en: 'Double-check characters for typos before transacting or trusting this credential.',
      },
    ],
    explanation: detail,
    details: [],
    supportsLiveLookup: false,
  };
}

export function auditCryptoArtifact(input: string): AuditResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return invalidResult('unknown', 'Empty Input', {
      id: 'Masukkan alamat blockchain, JWT, atau SSH public key untuk diaudit.',
      en: 'Enter a blockchain address, JWT token, or SSH public key to audit.',
    });
  }

  const secretWarning = checkPrivateKeyLeak(trimmed);
  if (secretWarning) return secretWarning;

  const btc = tryParseBitcoin(trimmed);
  if (btc) return btc;

  const evm = tryParseEvm(trimmed);
  if (evm) return evm;

  const jwt = tryParseJwt(trimmed);
  if (jwt) return jwt;

  const ssh = tryParseSsh(trimmed);
  if (ssh) return ssh;

  const rawPub = tryParseRawHexPubkey(trimmed);
  if (rawPub) return rawPub;

  const sol = tryParseSolanaOrBase58Pubkey(trimmed);
  if (sol) return sol;

  return invalidResult('unknown', 'Unrecognized Artifact Format', {
    id: 'Format belum dikenali. Coba alamat Bitcoin (1.../3.../bc1q.../bc1p...), EVM (0x...), Solana Base58 (32B), JWT (eyJ...), SSH public key, atau SEC1 hex (02.../03.../04...).',
    en: 'Unrecognized format. Try Bitcoin (1.../3.../bc1q.../bc1p...), EVM (0x...), Solana Base58 (32B), JWT (eyJ...), SSH public key, or SEC1 pubkey hex.',
  });
}
