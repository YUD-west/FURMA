import crypto from 'crypto';

/**
 * Generates a cryptographically secure, high-entropy incident ticket number.
 * Format: FURMA-[UTC_YEAR]-[16_UPPERCASE_HEX_CHARS]
 * Example: FURMA-2026-F48E0D7B2A91C3E5
 * Entropy: 64 bits of CSPRNG randomness (approx 1.84 x 10^19 unique combinations per year)
 */
export function generateTicketNumber(): string {
  const year = new Date().getUTCFullYear();
  const entropy = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `FURMA-${year}-${entropy}`;
}
