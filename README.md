# KriptoLab — Universal Cryptography & Post-Quantum Workbench

Interactive, **100% client-side** cryptographic workbench built to cut through quantum/AI FUD across **Bitcoin, EVM, Solana, Zero-Knowledge Proofs, and Web2 infrastructure (JWT / OpenSSH / TLS 1.3)** using real mathematical execution in the browser.

## Key Modules

1. **Universal Artifact & Address Auditor**
   - **Bitcoin**: `P2PKH (1...)`, `P2SH (3...)`, `SegWit v0 (bc1q...)`, `Taproot v1 (bc1p...)`, and raw `SEC1` pubkeys — validates `Base58Check`, `Bech32`, `Bech32m`, and `secp256k1` `lift_x`. Optional read-only `mempool.space` lookup detects address reuse / spent UTXO key exposure.
   - **Ethereum / EVM**: Validates `EIP-55` Keccak-256 checksum and explains `nonce = 0` vs `ecrecover` exposure (`ERC-4337` / `EIP-7702` Account Abstraction upgrade path), with optional read-only public RPC `nonce` & bytecode lookup.
   - **Solana / Ed25519**: Distinguishes **on-curve wallet addresses** (raw 32-byte pubkey exposed at rest) from **off-curve PDAs** (no private key).
   - **Web2 Infrastructure**: Decodes **JWT** (`alg: RS256 / ES256 / EdDSA / HS256 / none`) and **OpenSSH RFC 4253** wire blobs (`ssh-rsa`, `ssh-ed25519`, `ecdsa-sha2-nistp256`) with SHA-256 fingerprints.
   - **Privacy Guard**: Blocks external lookups and warns immediately if PEM, WIF, or 64-byte secret key material is pasted.

2. **Live Classical vs NIST Post-Quantum Lab**
   - Executes real `KeyGen`, `Sign/Encapsulate`, `Verify/Decapsulate`, and **1-bit negative tamper tests** in-browser using audited [@noble](https://paulmillr.com/noble/) libraries:
     - Classical: `secp256k1` (ECDSA & BIP-340 Schnorr), `Ed25519`, `NIST P-256`, `X25519`
     - **NIST FIPS 204**: `ML-DSA-44`, `ML-DSA-65`, `ML-DSA-87` (Dilithium)
     - **NIST FIPS 205**: `SLH-DSA-SHA2-128f` (SPHINCS+)
     - **NIST FIPS 203 & Hybrid**: `ML-KEM-768` (Kyber) & `Hybrid X25519 + ML-KEM-768`
   - Includes an interactive **Blockspace & MTU Payload Footprint Simulator**.

3. **Universal Protocol & ZK Threat Matrix**
   - Separates immediate **HNDL (Harvest Now, Decrypt Later)** risks on key exchange from future **CRQC** signature forgery, and clarifies why **pairing/curve SNARKs** (`Groth16`/`KZG`) face quantum *soundness* breaks while **hash-based STARKs** (`FRI`) remain post-quantum plausibly secure.

4. **Interactive Math Intuition**
   - Side-by-side visualizer showing cyclic subgroup periodicity (`a + b·k ≡ 0 mod 29`, exploitable by Shor's QFT) vs noisy **Learning With Errors (LWE)** lattices (`b = A·s + e mod q`), plus a **Shor vs Grover** security scaling explorer.

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run Vitest unit & live crypto round-trip tests
npm run build    # TypeScript check + production bundle
```

## Cryptographic Libraries

- `@noble/curves` (`secp256k1`, `ed25519`, `p256`, `x25519`)
- `@noble/post-quantum` (`ml-dsa`, `ml-kem`, `slh-dsa`, `hybrid`)
- `@noble/hashes` (`sha256`, `ripemd160`, `keccak_256`)
- `@scure/base` (`base58`, `base58check`, `bech32`, `bech32m`, `base64`, `base64urlnopad`)
