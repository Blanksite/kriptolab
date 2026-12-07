import { ed25519 } from '@noble/curves/ed25519.js';
import { schnorr } from '@noble/curves/secp256k1.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { base58, base64, base64urlnopad, bech32, bech32m } from '@scure/base';
import type { BilingualText } from '../types/kriptolab';

export interface AuditorPreset {
  id: string;
  label: string;
  tag: BilingualText;
  value: string;
}

// Deterministic demo artifacts generated cleanly from public test seeds/vectors (NEVER real user secrets)
function buildDeterministicDemoSamples() {
  // 1. Taproot (bc1p...) from deterministic public demo x-only key
  const taprootSeed = sha256(new TextEncoder().encode('kriptolab-demo-taproot-v1'));
  const taprootXOnly = schnorr.getPublicKey(taprootSeed);
  const taprootWords = [1, ...bech32m.toWords(taprootXOnly)];
  const taprootDemoAddr = bech32m.encode('bc', taprootWords);

  // 2. Native SegWit (bc1q...) — Satoshi / Hal Finney style or famous clean SegWit donation/test vector
  // Let's use a real mainnet famous address for optional live lookup OR deterministic fresh SegWit:
  // bc1q00000000000000000000000000000000000000? Let's use deterministic valid P2WPKH + famous Vitalik EVM + Satoshi Legacy!
  const segwitProgram = hexToBytes('751e76e8199196d454941c45d1b3a323f1433bd6'); // BIP-173 official test vector (pubkey hash of 0279BE667E...)
  const segwitDemoAddr = bech32.encode('bc', [0, ...bech32.toWords(segwitProgram)]);

  // 3. Solana on-curve Ed25519 public key (deterministic demo keypair)
  const solSeed = sha256(new TextEncoder().encode('kriptolab-demo-solana-wallet-v1'));
  const solPub = ed25519.getPublicKey(solSeed);
  const solOnCurveAddr = base58.encode(solPub);

  // 4. Solana off-curve PDA (find deterministic 32-byte hash that is mathematically OFF Ed25519 curve)
  let pdaBytes = sha256(new TextEncoder().encode('kriptolab-demo-pda-bump-0'));
  for (let bump = 255; bump >= 0; bump--) {
    const candidate = sha256(
      new TextEncoder().encode(`kriptolab-pda-vault-ProgramDerivedAddress-${bump}`)
    );
    if (!ed25519.utils.isValidPublicKey(candidate, false)) {
      pdaBytes = candidate;
      break;
    }
  }
  const solPdaAddr = base58.encode(pdaBytes);

  // 5. JWT Demo Token (ES256 header + payload + synthetic 64-byte signature)
  const jwtHeader = base64urlnopad.encode(
    new TextEncoder().encode(JSON.stringify({ alg: 'ES256', typ: 'JWT', kid: 'oidc-demo-2026' }))
  );
  const jwtPayload = base64urlnopad.encode(
    new TextEncoder().encode(
      JSON.stringify({ sub: 'dev-indo-01', role: 'researcher', exp: 1893456000 })
    )
  );
  const sigPartA = sha256(new TextEncoder().encode('kriptolab-demo-sig-a'));
  const sigPartB = sha256(new TextEncoder().encode('kriptolab-demo-sig-b'));
  const sigBytes = new Uint8Array(64);
  sigBytes.set(sigPartA, 0);
  sigBytes.set(sigPartB, 32);
  const jwtSig = base64urlnopad.encode(sigBytes);
  const jwtEs256Demo = `${jwtHeader}.${jwtPayload}.${jwtSig}`;

  // 6. OpenSSH Ed25519 Public Key (valid RFC 4253 binary wire format)
  const sshType = new TextEncoder().encode('ssh-ed25519');
  const sshBlob = new Uint8Array(4 + sshType.length + 4 + solPub.length);
  const view = new DataView(sshBlob.buffer);
  view.setUint32(0, sshType.length, false);
  sshBlob.set(sshType, 4);
  view.setUint32(4 + sshType.length, solPub.length, false);
  sshBlob.set(solPub, 8 + sshType.length);
  const sshEd25519Demo = `ssh-ed25519 ${base64.encode(sshBlob)} dev@kriptolab.id`;

  // 7. Raw SEC1 compressed pubkey (Bitcoin generator G = 0279be66...)
  const rawSec1Demo = bytesToHex(
    hexToBytes('0279be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798')
  );

  return {
    taprootDemoAddr,
    segwitDemoAddr,
    solOnCurveAddr,
    solPdaAddr,
    jwtEs256Demo,
    sshEd25519Demo,
    rawSec1Demo,
  };
}

const DEMO = buildDeterministicDemoSamples();

export const AUDITOR_PRESETS: AuditorPreset[] = [
  {
    id: 'btc-taproot',
    label: 'BTC Taproot (bc1p...)',
    tag: { id: 'Terpapar At-Rest', en: 'Exposed At-Rest' },
    value: DEMO.taprootDemoAddr,
  },
  {
    id: 'btc-segwit',
    label: 'BTC SegWit v0 (bc1q...)',
    tag: { id: 'Hash-Shielded', en: 'Hash-Shielded' },
    value: DEMO.segwitDemoAddr,
  },
  {
    id: 'btc-legacy',
    label: 'BTC Genesis (1A1z...)',
    tag: { id: 'Legacy P2PKH', en: 'Legacy P2PKH' },
    value: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
  },
  {
    id: 'evm-vitalik',
    label: 'ETH Vitalik (0xd8dA...)',
    tag: { id: 'EIP-55 / Nonce > 0', en: 'EIP-55 / Nonce > 0' },
    value: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
  },
  {
    id: 'sol-wallet',
    label: 'Solana Wallet (On-Curve)',
    tag: { id: 'Ed25519 Terpapar', en: 'Ed25519 Exposed' },
    value: DEMO.solOnCurveAddr,
  },
  {
    id: 'sol-pda',
    label: 'Solana PDA (Off-Curve)',
    tag: { id: 'Tanpa Private Key', en: 'No Private Key' },
    value: DEMO.solPdaAddr,
  },
  {
    id: 'jwt-es256',
    label: 'JWT (ES256)',
    tag: { id: 'Web2 Auth', en: 'Web2 Auth' },
    value: DEMO.jwtEs256Demo,
  },
  {
    id: 'ssh-ed25519',
    label: 'SSH (ssh-ed25519)',
    tag: { id: 'RFC 4253 Wire', en: 'RFC 4253 Wire' },
    value: DEMO.sshEd25519Demo,
  },
  {
    id: 'raw-sec1',
    label: 'Raw SEC1 Pubkey (G)',
    tag: { id: 'secp256k1 Point', en: 'secp256k1 Point' },
    value: DEMO.rawSec1Demo,
  },
];
