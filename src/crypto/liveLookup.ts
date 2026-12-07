import type { LiveChainLookup } from '../types/kriptolab';

interface MempoolAddressResponse {
  address: string;
  chain_stats: {
    funded_txo_count: number;
    funded_txo_sum: number;
    spent_txo_count: number;
    spent_txo_sum: number;
    tx_count: number;
  };
  mempool_stats: {
    funded_txo_count: number;
    spent_txo_count: number;
    tx_count: number;
  };
}

async function fetchJsonRpc(rpcUrl: string, method: string, params: unknown[]): Promise<string> {
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const data = (await res.json()) as { result?: string; error?: { message: string } };
  if (data.error) throw new Error(data.error.message);
  return data.result ?? '0x0';
}

export async function lookupLiveExposure(
  target: NonNullable<{ kind: 'btc_mempool' | 'evm_rpc'; identifier: string }>,
  isTaproot: boolean
): Promise<LiveChainLookup> {
  if (target.kind === 'btc_mempool') {
    const isTestnet = /^(tb1|bcrt1|m|n|2)/i.test(target.identifier);
    const baseUrl = isTestnet ? 'https://mempool.space/testnet/api' : 'https://mempool.space/api';
    const res = await fetch(`${baseUrl}/address/${encodeURIComponent(target.identifier)}`);
    if (!res.ok) {
      throw new Error(`mempool.space returned HTTP ${res.status}`);
    }
    const data = (await res.json()) as MempoolAddressResponse;
    const spentCount = data.chain_stats.spent_txo_count + data.mempool_stats.spent_txo_count;
    const fundedCount = data.chain_stats.funded_txo_count + data.mempool_stats.funded_txo_count;
    const pubkeyExposed = isTaproot || spentCount > 0;
    const balanceSats = data.chain_stats.funded_txo_sum - data.chain_stats.spent_txo_sum;

    return {
      status: 'success',
      source: isTestnet ? 'mempool.space (Testnet)' : 'mempool.space (Mainnet)',
      pubkeyExposedOnChain: pubkeyExposed,
      summary: isTaproot
        ? {
            id: 'Karena ini Taproot (P2TR), public key x-only selalu terekspos at-rest sejak alamat didanai — terlepas dari apakah sudah pernah dibelanjakan.',
            en: 'Because this is Taproot (P2TR), the x-only public key is always exposed at rest once funded, regardless of spend count.',
          }
        : spentCount > 0
          ? {
              id: `TEREKSPOS DI BLOCKCHAIN! Alamat ini memiliki ${spentCount} output yang pernah dibelanjakan — script/witness transaksi keluar telah mencatat public key atau redeemScript secara permanen.`,
              en: `EXPOSED ON-CHAIN! This address has ${spentCount} spent output(s) — outgoing tx witness/scriptSig permanently revealed the public key or script.`,
            }
          : {
              id: 'AMAN TERLINDUNGI HASH! Belum ada transaksi keluar (spent_txo_count = 0), sehingga public key mentah belum pernah muncul di blockchain.',
              en: 'STILL HASH-SHIELDED! Zero outgoing spends (spent_txo_count = 0), so no raw public key has been published on-chain yet.',
            },
      metrics: [
        { label: { id: 'Total Tx', en: 'Total Txs' }, value: String(data.chain_stats.tx_count) },
        { label: { id: 'UTXO Diterima', en: 'Funded UTXOs' }, value: String(fundedCount) },
        { label: { id: 'UTXO Dibelanjakan', en: 'Spent UTXOs' }, value: String(spentCount) },
        {
          label: { id: 'Saldo Confirmed', en: 'Confirmed Balance' },
          value: `${(balanceSats / 1e8).toFixed(6)} BTC`,
        },
      ],
    };
  }

  // EVM JSON-RPC lookup with public fallback endpoints
  const rpcs = [
    'https://ethereum-rpc.publicnode.com',
    'https://cloudflare-eth.com',
  ];

  let lastError: unknown;
  for (const rpcUrl of rpcs) {
    try {
      const [nonceHex, codeHex] = await Promise.all([
        fetchJsonRpc(rpcUrl, 'eth_getTransactionCount', [target.identifier, 'latest']),
        fetchJsonRpc(rpcUrl, 'eth_getCode', [target.identifier, 'latest']),
      ]);

      const nonce = parseInt(nonceHex, 16);
      const isContract = codeHex !== '0x' && codeHex.length > 2;
      const pubkeyExposed = !isContract && nonce > 0;

      return {
        status: 'success',
        source: `Ethereum Mainnet RPC (${new URL(rpcUrl).hostname})`,
        pubkeyExposedOnChain: pubkeyExposed,
        summary: isContract
          ? {
              id: 'Alamat ini adalah Smart Contract (memiliki bytecode on-chain), bukan EOA biasa. Keamanan kuantumnya bergantung pada logika signer/verifikator di dalam kontrak (seperti ERC-4337).',
              en: 'This address is a Smart Contract (has deployed bytecode), not a plain EOA. Quantum safety depends on its internal signer/verifier logic.',
            }
          : nonce > 0
            ? {
                id: `PUBKEY SUDAH TEREKSPOS! EOA ini memiliki nonce = ${nonce}. Tanda tangan transaksi historisnya dapat diekstrak melalui ecrecover() untuk mendapatkan full secp256k1 public key.`,
                en: `PUBKEY ALREADY EXPOSED! This EOA has nonce = ${nonce}. Its historical transaction signatures allow anyone to recover the full secp256k1 public key via ecrecover().`,
              }
            : {
                id: 'AMAN TERLINDUNGI KECCAK-256! Nonce = 0 dan bukan kontrak — belum ada tanda tangan keluar yang membocorkan public key secp256k1.',
                en: 'KECCAK-SHIELDED! Nonce = 0 and no deployed code — no outgoing signature has leaked the secp256k1 public key yet.',
              },
        metrics: [
          {
            label: { id: 'Tipe Akun', en: 'Account Type' },
            value: isContract ? 'Smart Contract' : 'EOA (Externally Owned)',
          },
          { label: { id: 'Nonce (Tx Keluar)', en: 'Nonce (Outgoing Tx)' }, value: String(nonce) },
          {
            label: { id: 'Bytecode Length', en: 'Bytecode Length' },
            value: isContract ? `${(codeHex.length - 2) / 2} bytes` : '0 bytes',
          },
        ],
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error('All public EVM RPCs failed');
}
