import { Connection, PublicKey } from '@solana/web3.js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';

export class SolanaService {
  private connection: Connection;
  private programId: PublicKey;

  constructor() {
    this.connection = new Connection(config.solanaRpcUrl, 'confirmed');
    this.programId = new PublicKey(config.solanaProgramId);
  }

  public getConnection(): Connection {
    return this.connection;
  }

  public getProgramId(): PublicKey {
    return this.programId;
  }

  public async getIncidentPda(reporterPubkey: PublicKey, waterPointId: string): Promise<[PublicKey, number]> {
    return PublicKey.findProgramAddressSync(
      [
        Buffer.from('incident'),
        reporterPubkey.toBuffer(),
        Buffer.from(waterPointId),
      ],
      this.programId
    );
  }

  public async verifySignature(signature: string): Promise<boolean> {
    try {
      const tx = await this.connection.getTransaction(signature, {
        maxSupportedTransactionVersion: 0,
      });
      return tx !== null && tx.meta?.err === null;
    } catch (err) {
      logger.error('Failed to verify Solana transaction signature:', err);
      return false;
    }
  }
}

export const solanaService = new SolanaService();
