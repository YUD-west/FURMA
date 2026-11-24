import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  jwtSecret: process.env.JWT_SECRET || 'furma_super_secret_restoration_key_2026',
  solanaRpcUrl: process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
  solanaProgramId: process.env.SOLANA_PROGRAM_ID || 'FuRMA111111111111111111111111111111111111111',
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
};
