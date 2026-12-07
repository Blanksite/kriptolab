export type Lang = 'id' | 'en';

export type UiMode = 'beginner' | 'pro';

export type RiskLevel = 'quantum_safe' | 'conditional' | 'quantum_exposed';

export type ArtifactEcosystem =
  | 'bitcoin'
  | 'evm'
  | 'solana'
  | 'jwt'
  | 'ssh'
  | 'raw_pubkey'
  | 'private_key_warning'
  | 'unknown';

export interface BilingualText {
  id: string;
  en: string;
}

export interface AuditDetailRow {
  label: BilingualText;
  value: string;
  mono?: boolean;
}

export interface LiveChainLookup {
  status: 'idle' | 'loading' | 'success' | 'error';
  source: string;
  pubkeyExposedOnChain?: boolean;
  summary?: BilingualText;
  metrics?: Array<{ label: BilingualText; value: string }>;
  errorMessage?: string;
}

export interface AuditResult {
  valid: boolean;
  ecosystem: ArtifactEcosystem;
  formatName: string;
  riskLevel: RiskLevel;
  riskBadge: BilingualText;
  primitive: string;
  mathProblem: string;
  classicalBits: number;
  quantumBits: number;
  pubkeyExposedAtRest: boolean;
  checksumStatus: {
    checked: boolean;
    valid: boolean;
    detail: BilingualText;
  };
  attackVectors: BilingualText[];
  mitigations: BilingualText[];
  explanation: BilingualText;
  details: AuditDetailRow[];
  rawBytesHex?: string;
  supportsLiveLookup: boolean;
  liveLookupTarget?: {
    kind: 'btc_mempool' | 'evm_rpc';
    identifier: string;
  };
}

export type CryptoAlgorithmId =
  | 'secp256k1_ecdsa'
  | 'secp256k1_schnorr'
  | 'ed25519'
  | 'p256_ecdsa'
  | 'ml_dsa_44'
  | 'ml_dsa_65'
  | 'ml_dsa_87'
  | 'slh_dsa_128f'
  | 'x25519'
  | 'ml_kem_768'
  | 'hybrid_x25519_ml_kem_768';

export type AlgoCategory = 'classical_sig' | 'pqc_lattice_sig' | 'pqc_hash_sig' | 'kem';

export interface LiveBenchmarkRun {
  id: CryptoAlgorithmId;
  name: string;
  standard: string;
  ecosystem: string;
  category: AlgoCategory;
  kind: 'signature' | 'kem';
  quantumSafe: boolean;
  classicalBits: number;
  quantumBits: number;
  keygenMs: number;
  opPrimaryMs: number; // Sign or Encapsulate
  opSecondaryMs: number; // Verify or Decapsulate
  publicKeyBytes: number;
  secretKeyBytes: number;
  artifactBytes: number; // Signature or Ciphertext
  verifiedValid: boolean;
  tamperRejected: boolean;
  publicKeyPreviewHex: string;
  artifactPreviewHex: string;
  sharedSecretPreviewHex?: string;
  timestamp: number;
}

export type MatrixCategory = 'all' | 'l1_chain' | 'zk_proof' | 'web2_infra' | 'symmetric_hash';

export interface ProtocolMatrixEntry {
  id: string;
  name: string;
  category: Exclude<MatrixCategory, 'all'>;
  primitive: string;
  mathAssumption: string;
  classicalSecurity: string;
  quantumStatus: RiskLevel;
  hndlUrgency: 'critical_now' | 'moderate' | 'low_none';
  signatureOrProofSize: string;
  summary: BilingualText;
  upgradePath: BilingualText;
}
