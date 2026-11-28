import dotenv from 'dotenv';
dotenv.config();

if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('CRITICAL SECURITY ERROR: JWT_SECRET must be explicitly set in production environment.');
}

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'furma_production_hardened_secret_key_2026_safe',
  solanaRpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
  solanaProgramId: process.env.SOLANA_PROGRAM_ID || 'FuRMA111111111111111111111111111111111111111',
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
};
