import { ed25519, x25519 } from '@noble/curves/ed25519.js';
import { p256 } from '@noble/curves/nist.js';
import { schnorr, secp256k1 } from '@noble/curves/secp256k1.js';
import { bytesToHex } from '@noble/hashes/utils.js';
import { _ecdhKem, ml_kem768_x25519 } from '@noble/post-quantum/hybrid.js';
import { ml_dsa44, ml_dsa65, ml_dsa87 } from '@noble/post-quantum/ml-dsa.js';
import { ml_kem768 } from '@noble/post-quantum/ml-kem.js';
import { slh_dsa_sha2_128f } from '@noble/post-quantum/slh-dsa.js';
import { equalBytes } from '@noble/post-quantum/utils.js';
import type { AlgoCategory, CryptoAlgorithmId, LiveBenchmarkRun } from '../types/kriptolab';

export interface AlgorithmSpec {
  id: CryptoAlgorithmId;
  name: string;
  standard: string;
  ecosystem: string;
  category: AlgoCategory;
  kind: 'signature' | 'kem';
  quantumSafe: boolean;
  classicalBits: number;
  quantumBits: number;
}

export const ALGORITHM_SPECS: AlgorithmSpec[] = [
  {
    id: 'secp256k1_ecdsa',
    name: 'secp256k1 (ECDSA)',
    standard: 'SEC 2 / RFC 6979',
    ecosystem: 'Bitcoin Legacy/SegWit, Ethereum, Cosmos',
    category: 'classical_sig',
    kind: 'signature',
    quantumSafe: false,
    classicalBits: 128,
    quantumBits: 0,
  },
  {
    id: 'secp256k1_schnorr',
    name: 'secp256k1 (Schnorr)',
    standard: 'BIP-340',
    ecosystem: 'Bitcoin Taproot (bc1p...)',
    category: 'classical_sig',
    kind: 'signature',
    quantumSafe: false,
    classicalBits: 128,
    quantumBits: 0,
  },
  {
    id: 'ed25519',
    name: 'Ed25519',
    standard: 'RFC 8032',
    ecosystem: 'Solana, Sui, SSH, TLS, JWT EdDSA',
    category: 'classical_sig',
    kind: 'signature',
    quantumSafe: false,
    classicalBits: 128,
    quantumBits: 0,
  },
  {
    id: 'p256_ecdsa',
    name: 'NIST P-256 (ECDSA)',
    standard: 'FIPS 186-5 / secp256r1',
    ecosystem: 'WebAuthn Passkeys, Apple Secure Enclave, TLS, JWT ES256',
    category: 'classical_sig',
    kind: 'signature',
    quantumSafe: false,
    classicalBits: 128,
    quantumBits: 0,
  },
  {
    id: 'ml_dsa_44',
    name: 'ML-DSA-44 (Dilithium2)',
    standard: 'NIST FIPS 204 (Cat 2)',
    ecosystem: 'PQC Low-Latency Auth / IoT',
    category: 'pqc_lattice_sig',
    kind: 'signature',
    quantumSafe: true,
    classicalBits: 128,
    quantumBits: 128,
  },
  {
    id: 'ml_dsa_65',
    name: 'ML-DSA-65 (Dilithium3)',
    standard: 'NIST FIPS 204 (Cat 3)',
    ecosystem: 'Recommended General PQC Signatures / TLS / Code Signing',
    category: 'pqc_lattice_sig',
    kind: 'signature',
    quantumSafe: true,
    classicalBits: 192,
    quantumBits: 192,
  },
  {
    id: 'ml_dsa_87',
    name: 'ML-DSA-87 (Dilithium5)',
    standard: 'NIST FIPS 204 (Cat 5)',
    ecosystem: 'High-Assurance / CNSA 2.0 Compliant Long-Term Identity',
    category: 'pqc_lattice_sig',
    kind: 'signature',
    quantumSafe: true,
    classicalBits: 256,
    quantumBits: 256,
  },
  {
    id: 'slh_dsa_128f',
    name: 'SLH-DSA-SHA2-128f',
    standard: 'NIST FIPS 205 (SPHINCS+)',
    ecosystem: 'Hash-Only Conservative Backup (Zero Lattice Assumption)',
    category: 'pqc_hash_sig',
    kind: 'signature',
    quantumSafe: true,
    classicalBits: 128,
    quantumBits: 128,
  },
  {
    id: 'x25519',
    name: 'X25519 (ECDH KEM)',
    standard: 'RFC 7748',
    ecosystem: 'Classical TLS 1.3, Signal, WireGuard (Vulnerable to HNDL)',
    category: 'kem',
    kind: 'kem',
    quantumSafe: false,
    classicalBits: 128,
    quantumBits: 0,
  },
  {
    id: 'ml_kem_768',
    name: 'ML-KEM-768 (Kyber)',
    standard: 'NIST FIPS 203 (Cat 3)',
    ecosystem: 'Pure Post-Quantum Key Encapsulation',
    category: 'kem',
    kind: 'kem',
    quantumSafe: true,
    classicalBits: 192,
    quantumBits: 192,
  },
  {
    id: 'hybrid_x25519_ml_kem_768',
    name: 'Hybrid X25519 + ML-KEM-768',
    standard: 'IETF TLS / Signal PQ3 Pattern',
    ecosystem: 'Chrome, Cloudflare, iMessage PQ3, OpenSSH 9.9+',
    category: 'kem',
    kind: 'kem',
    quantumSafe: true,
    classicalBits: 192,
    quantumBits: 192,
  },
];

interface SimpleSigner {
  keygen: () => { secretKey: Uint8Array; publicKey: Uint8Array };
  sign: (msg: Uint8Array, secretKey: Uint8Array) => Uint8Array;
  verify: (sig: Uint8Array, msg: Uint8Array, publicKey: Uint8Array) => boolean;
}

interface SimpleKem {
  keygen: () => { secretKey: Uint8Array; publicKey: Uint8Array };
  encapsulate: (publicKey: Uint8Array) => { cipherText: Uint8Array; sharedSecret: Uint8Array };
  decapsulate: (cipherText: Uint8Array, secretKey: Uint8Array) => Uint8Array;
}

const x25519Kem = _ecdhKem(x25519);

function getSigner(id: CryptoAlgorithmId): SimpleSigner | null {
  switch (id) {
    case 'secp256k1_ecdsa':
      return secp256k1;
    case 'secp256k1_schnorr':
      return schnorr;
    case 'ed25519':
      return ed25519;
    case 'p256_ecdsa':
      return p256;
    case 'ml_dsa_44':
      return ml_dsa44;
    case 'ml_dsa_65':
      return ml_dsa65;
    case 'ml_dsa_87':
      return ml_dsa87;
    case 'slh_dsa_128f':
      return slh_dsa_sha2_128f;
    default:
      return null;
  }
}

function getKem(id: CryptoAlgorithmId): SimpleKem | null {
  switch (id) {
    case 'x25519':
      return x25519Kem;
    case 'ml_kem_768':
      return ml_kem768;
    case 'hybrid_x25519_ml_kem_768':
      return ml_kem768_x25519;
    default:
      return null;
  }
}

function flipFirstBit(bytes: Uint8Array): Uint8Array {
  const copy = new Uint8Array(bytes);
  if (copy.length > 0) {
    copy[0] ^= 0x01;
  }
  return copy;
}

function previewHex(bytes: Uint8Array): string {
  const hexStr = bytesToHex(bytes);
  if (hexStr.length <= 44) return `0x${hexStr}`;
  return `0x${hexStr.slice(0, 22)}…${hexStr.slice(-16)}`;
}

export function runLiveBenchmark(id: CryptoAlgorithmId, messageText: string): LiveBenchmarkRun {
  const spec = ALGORITHM_SPECS.find((item) => item.id === id);
  if (!spec) {
    throw new Error(`Unknown algorithm id: ${id}`);
  }

  const msgBytes = new TextEncoder().encode(messageText || 'KriptoLab Post-Quantum Audit');

  if (spec.kind === 'signature') {
    const signer = getSigner(id);
    if (!signer) throw new Error(`Missing signer for ${id}`);

    const t0 = performance.now();
    const { secretKey, publicKey } = signer.keygen();
    const t1 = performance.now();
    const signature = signer.sign(msgBytes, secretKey);
    const t2 = performance.now();
    const verifiedValid = signer.verify(signature, msgBytes, publicKey);
    const t3 = performance.now();

    // Negative tamper test: flip 1 bit in a cloned message and ensure verify() rejects
    const tamperedMsg = flipFirstBit(msgBytes.length > 0 ? msgBytes : new Uint8Array([0x41]));
    const tamperRejected = !signer.verify(signature, tamperedMsg, publicKey);

    return {
      ...spec,
      keygenMs: Number((t1 - t0).toFixed(3)),
      opPrimaryMs: Number((t2 - t1).toFixed(3)),
      opSecondaryMs: Number((t3 - t2).toFixed(3)),
      publicKeyBytes: publicKey.length,
      secretKeyBytes: secretKey.length,
      artifactBytes: signature.length,
      verifiedValid,
      tamperRejected,
      publicKeyPreviewHex: previewHex(publicKey),
      artifactPreviewHex: previewHex(signature),
      timestamp: Date.now(),
    };
  }

  const kem = getKem(id);
  if (!kem) throw new Error(`Missing KEM for ${id}`);

  const t0 = performance.now();
  const { secretKey, publicKey } = kem.keygen();
  const t1 = performance.now();
  const { cipherText, sharedSecret } = kem.encapsulate(publicKey);
  const t2 = performance.now();
  const decapsulated = kem.decapsulate(cipherText, secretKey);
  const t3 = performance.now();

  const verifiedValid = equalBytes(sharedSecret, decapsulated);

  // Negative tamper test: flip 1 bit in ciphertext; ML-KEM uses implicit rejection (random key),
  // X25519 derives a different point -> decapsulated secret MUST NOT equal original sharedSecret
  const tamperedCipher = flipFirstBit(cipherText);
  let tamperRejected = false;
  try {
    const decapsulatedTampered = kem.decapsulate(tamperedCipher, secretKey);
    tamperRejected = !equalBytes(sharedSecret, decapsulatedTampered);
  } catch {
    tamperRejected = true;
  }

  return {
    ...spec,
    keygenMs: Number((t1 - t0).toFixed(3)),
    opPrimaryMs: Number((t2 - t1).toFixed(3)),
    opSecondaryMs: Number((t3 - t2).toFixed(3)),
    publicKeyBytes: publicKey.length,
    secretKeyBytes: secretKey.length,
    artifactBytes: cipherText.length,
    verifiedValid,
    tamperRejected,
    publicKeyPreviewHex: previewHex(publicKey),
    artifactPreviewHex: previewHex(cipherText),
    sharedSecretPreviewHex: previewHex(sharedSecret),
    timestamp: Date.now(),
  };
}
