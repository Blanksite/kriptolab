import { describe, expect, it } from 'vitest';
import { AUDITOR_PRESETS } from '../data/presets';
import { auditCryptoArtifact, computeEip55Address } from './auditor';
import { ALGORITHM_SPECS, runLiveBenchmark } from './pqcEngine';

describe('Universal Cryptography Artifact Auditor', () => {
  it('validates every quick-sample preset cleanly', () => {
    for (const preset of AUDITOR_PRESETS) {
      const result = auditCryptoArtifact(preset.value);
      expect(result.valid, `Preset ${preset.id} should be valid`).toBe(true);
      expect(result.checksumStatus.valid, `Preset ${preset.id} checksum should pass`).toBe(true);
    }
  });

  it('detects Taproot bc1p as at-rest quantum exposed and SegWit bc1q as hash-shielded', () => {
    const taproot = AUDITOR_PRESETS.find((p) => p.id === 'btc-taproot')!;
    const segwit = AUDITOR_PRESETS.find((p) => p.id === 'btc-segwit')!;

    const taprootAudit = auditCryptoArtifact(taproot.value);
    expect(taprootAudit.ecosystem).toBe('bitcoin');
    expect(taprootAudit.pubkeyExposedAtRest).toBe(true);
    expect(taprootAudit.riskLevel).toBe('quantum_exposed');

    const segwitAudit = auditCryptoArtifact(segwit.value);
    expect(segwitAudit.ecosystem).toBe('bitcoin');
    expect(segwitAudit.pubkeyExposedAtRest).toBe(false);
    expect(segwitAudit.riskLevel).toBe('conditional');
  });

  it('rejects corrupted Bitcoin Bech32 checksum and mixed-case Bech32', () => {
    const segwit = AUDITOR_PRESETS.find((p) => p.id === 'btc-segwit')!.value;
    const corrupted = segwit.slice(0, -1) + (segwit.endsWith('q') ? 'p' : 'q');
    const mixedCase = segwit.slice(0, 6).toUpperCase() + segwit.slice(6);

    expect(auditCryptoArtifact(corrupted).valid).toBe(false);
    expect(auditCryptoArtifact(mixedCase).valid).toBe(false);
  });

  it('validates EVM EIP-55 checksum and detects typos', () => {
    const vitalik = '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
    expect(computeEip55Address(vitalik.slice(2))).toBe(vitalik);
    expect(auditCryptoArtifact(vitalik).valid).toBe(true);

    // Flip one letter case -> invalid mixed-case EIP-55 checksum
    const badCase = '0xD8dA6BF26964aF9D7eEd9e03E53415D37aA96045';
    const badAudit = auditCryptoArtifact(badCase);
    expect(badAudit.valid).toBe(false);
    expect(badAudit.checksumStatus.valid).toBe(false);
  });

  it('distinguishes Solana on-curve wallet vs off-curve PDA', () => {
    const wallet = AUDITOR_PRESETS.find((p) => p.id === 'sol-wallet')!;
    const pda = AUDITOR_PRESETS.find((p) => p.id === 'sol-pda')!;

    const walletRes = auditCryptoArtifact(wallet.value);
    expect(walletRes.ecosystem).toBe('solana');
    expect(walletRes.pubkeyExposedAtRest).toBe(true);
    expect(walletRes.riskLevel).toBe('quantum_exposed');

    const pdaRes = auditCryptoArtifact(pda.value);
    expect(pdaRes.ecosystem).toBe('solana');
    expect(pdaRes.pubkeyExposedAtRest).toBe(false);
    expect(pdaRes.riskLevel).toBe('quantum_safe');
  });

  it('differentiates JWT HS256 vs ES256 vs alg=none', () => {
    const es256 = AUDITOR_PRESETS.find((p) => p.id === 'jwt-es256')!;
    const esAudit = auditCryptoArtifact(es256.value);
    expect(esAudit.ecosystem).toBe('jwt');
    expect(esAudit.riskLevel).toBe('quantum_exposed');

    const hsHeader = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).replace(/=+$/, '');
    const payload = btoa(JSON.stringify({ sub: '123' })).replace(/=+$/, '');
    const hsAudit = auditCryptoArtifact(`${hsHeader}.${payload}.c2lnbmF0dXJl`);
    expect(hsAudit.riskLevel).toBe('quantum_safe');
    expect(hsAudit.quantumBits).toBe(128);

    const noneHeader = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' })).replace(/=+$/, '');
    const noneAudit = auditCryptoArtifact(`${noneHeader}.${payload}.`);
    expect(noneAudit.valid).toBe(false);
    expect(noneAudit.classicalBits).toBe(0);
  });

  it('triggers private key security guard on PEM / WIF / 64-byte JSON keypair', () => {
    const pemRes = auditCryptoArtifact('-----BEGIN PRIVATE KEY-----\nMC4CAQAw\n-----END PRIVATE KEY-----');
    expect(pemRes.ecosystem).toBe('private_key_warning');
    expect(pemRes.supportsLiveLookup).toBe(false);

    const solArray = `[${new Array(64).fill(7).join(',')}]`;
    expect(auditCryptoArtifact(solArray).ecosystem).toBe('private_key_warning');
  });

  it('decodes OpenSSH ssh-ed25519 wire blob and raw SEC1 secp256k1 point accurately', () => {
    const sshPreset = AUDITOR_PRESETS.find((p) => p.id === 'ssh-ed25519')!;
    const sshAudit = auditCryptoArtifact(sshPreset.value);
    expect(sshAudit.ecosystem).toBe('ssh');
    expect(sshAudit.valid).toBe(true);
    expect(sshAudit.details.some((d) => d.value.startsWith('SHA256:'))).toBe(true);

    const rawSec1 = AUDITOR_PRESETS.find((p) => p.id === 'raw-sec1')!;
    const rawAudit = auditCryptoArtifact(rawSec1.value);
    expect(rawAudit.ecosystem).toBe('raw_pubkey');
    expect(rawAudit.details.some((d) => d.value === '1BgGZ9tcN4rm9KBzDn7KprQz87SZ26SAMH')).toBe(true);
  });
});

describe('Live Classical & NIST Post-Quantum Cryptography Engine', () => {
  it('executes keygen, sign/encap, verify/decap, and 1-bit tamper rejection across all 11 algorithms', () => {
    const msg = 'KriptoLab Dev Indo Test 2026';
    for (const spec of ALGORITHM_SPECS) {
      const result = runLiveBenchmark(spec.id, msg);
      expect(result.verifiedValid, `${spec.id} valid check`).toBe(true);
      expect(result.tamperRejected, `${spec.id} 1-bit tamper check`).toBe(true);
      expect(result.publicKeyBytes).toBeGreaterThan(0);
      expect(result.artifactBytes).toBeGreaterThan(0);
    }
  }, 30000);

  it('matches exact NIST FIPS 203/204/205 byte lengths', () => {
    const mlDsa65 = runLiveBenchmark('ml_dsa_65', 'fips-204');
    expect(mlDsa65.publicKeyBytes).toBe(1952);
    expect(mlDsa65.artifactBytes).toBe(3309);

    const mlKem768 = runLiveBenchmark('ml_kem_768', 'fips-203');
    expect(mlKem768.publicKeyBytes).toBe(1184);
    expect(mlKem768.artifactBytes).toBe(1088);

    const slh128f = runLiveBenchmark('slh_dsa_128f', 'fips-205');
    expect(slh128f.publicKeyBytes).toBe(32);
    expect(slh128f.artifactBytes).toBe(17088);
  }, 30000);
});
