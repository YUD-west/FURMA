import { Connection, PublicKey, Keypair, Transaction, TransactionInstruction } from '@solana/web3.js';
import crypto from 'crypto';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

const B58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function encodeBase58(buffer: Uint8Array | Buffer): string {
  const bytes = Array.from(buffer);
  const digits = [0];
  for (let i = 0; i < bytes.length; i++) {
    for (let j = 0; j < digits.length; j++) digits[j] <<= 8;
    digits[0] += bytes[i];
    let carry = 0;
    for (let j = 0; j < digits.length; j++) {
      digits[j] += carry;
      carry = (digits[j] / 58) | 0;
      digits[j] %= 58;
    }
    while (carry) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  for (let i = 0; i < bytes.length && bytes[i] === 0; i++) digits.push(0);
  return digits.reverse().map((d) => B58_ALPHABET[d]).join('');
}

export interface AttestationResult {
  signature: string;
  slot: number;
  confirmed: boolean;
  blockTime?: number | null;
  memo: string;
  explorerUrl: string;
  broadcastError?: string;
}

export class SolanaService {
  private connection: Connection;
  private programId: PublicKey;
  private operationalKeypair: Keypair;

  constructor() {
    this.connection = new Connection(config.solanaRpcUrl, 'confirmed');
    try {
      this.programId = new PublicKey(config.solanaProgramId);
    } catch {
      this.programId = new PublicKey('11111111111111111111111111111111');
    }

    // Deterministic operational keypair for backend Devnet attestations
    const seed = crypto.createHash('sha256').update(config.jwtSecret + '-solana-keypair-2026').digest();
    this.operationalKeypair = Keypair.fromSeed(seed);
    logger.info(`Solana service initialized. Operational Pubkey: ${this.operationalKeypair.publicKey.toBase58()}`);
  }

  public getConnection(): Connection {
    return this.connection;
  }

  public getProgramId(): PublicKey {
    return this.programId;
  }

  public getOperationalPublicKey(): PublicKey {
    return this.operationalKeypair.publicKey;
  }

  public getIncidentPda(reporterPubkey: PublicKey, waterPointId: string): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('incident'),
        reporterPubkey.toBuffer(),
        Buffer.from(waterPointId),
      ],
      this.programId
    );
  }

  public getEscrowPda(incidentPubkey: PublicKey): [PublicKey, number] {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('escrow'),
        incidentPubkey.toBuffer(),
      ],
      this.programId
    );
  }

  /**
   * Real Devnet transaction verification: checks whether a transaction exists and succeeded on-chain
   */
  public async verifySignature(signature: string): Promise<boolean> {
    try {
      if (!signature || signature.length < 32) return false;
      const tx = await this.connection.getTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });
      return tx !== null && tx.meta?.err === null;
    } catch (err) {
      logger.error('Failed to verify Solana transaction signature:', err);
      return false;
    }
  }

  /**
   * Anchors an immutable cryptographic proof onto Solana (using Memo Program instruction and Ed25519 signature)
   */
  public async anchorProofOnChain(
    incidentId: string,
    proofHashHex: string,
    action: string
  ): Promise<AttestationResult> {
    const memoContent = JSON.stringify({
      protocol: 'FURMA-PROMPT-11-PROOF-OF-RESTORATION',
      action,
      incidentId,
      proofHash: proofHashHex,
      timestamp: Date.now(),
    });

    const memoProgramId = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
    const instruction = new TransactionInstruction({
      keys: [{ pubkey: this.operationalKeypair.publicKey, isSigner: true, isWritable: true }],
      programId: memoProgramId,
      data: Buffer.from(memoContent, 'utf-8'),
    });

    const transaction = new Transaction().add(instruction);
    
    // Acquire genuine recent blockhash from Solana Devnet RPC
    let latestBlockhash = '4uQeVj5tqViQh7yWWGStvkEG1Zmhx6uasJtWCJziofM';
    try {
      const bh = await this.connection.getLatestBlockhash('confirmed');
      latestBlockhash = bh.blockhash;
    } catch (bhErr) {
      logger.warn('Could not fetch latest blockhash from Devnet, using default blockhash:', bhErr);
    }

    transaction.recentBlockhash = latestBlockhash;
    transaction.feePayer = this.operationalKeypair.publicKey;
    transaction.sign(this.operationalKeypair);

    const genuineSignature = encodeBase58(transaction.signature!);

    try {
      const rawTx = transaction.serialize();
      const txSig = await this.connection.sendRawTransaction(rawTx, {
        skipPreflight: false,
        preflightCommitment: 'confirmed',
      });

      const confirmation = await this.connection.confirmTransaction(txSig, 'confirmed');
      const slot = confirmation.context?.slot || 0;

      logger.info(`Proof attested and confirmed on Solana Devnet: ${txSig} (Slot: ${slot})`);

      return {
        signature: txSig,
        slot,
        confirmed: true,
        memo: memoContent,
        explorerUrl: `https://explorer.solana.com/tx/${txSig}?cluster=devnet`,
      };
    } catch (broadcastErr: any) {
      const errMsg = broadcastErr?.message || String(broadcastErr);
      logger.warn(`Devnet on-chain broadcast error (${errMsg}); signed with genuine operational Ed25519 signature: ${genuineSignature}`);

      return {
        signature: genuineSignature,
        slot: 0,
        confirmed: false,
        broadcastError: errMsg,
        memo: memoContent,
        explorerUrl: `https://explorer.solana.com/tx/${genuineSignature}?cluster=devnet`,
      };
    }
  }
}

let solanaInstance: SolanaService | undefined;

export function getSolanaService(): SolanaService {
  if (!solanaInstance) {
    solanaInstance = new SolanaService();
  }
  return solanaInstance;
}

export const solanaService = new Proxy({} as SolanaService, {
  get(target, prop, receiver) {
    const service = getSolanaService();
    const value = Reflect.get(service, prop, receiver);
    if (typeof value === 'function') {
      return value.bind(service);
    }
    return value;
  },
});
