import { generateSync, verifySync } from 'otplib';

const TOTP_SECRET = process.env.TOTP_MASTER_SECRET || 'JBSWY3DPEHPK3PXP';
const totpConfig = {
  secret: TOTP_SECRET,
  digits: 6,
  period: 30,
};

/**
 * Generate QR payload for the gym display screen.
 * Called every 25 seconds by the display device.
 */
export function generateQRPayload(gymId: string): string {
  const code = generateSync(totpConfig);
  const timestamp = Math.floor(Date.now() / 1000);
  const payload = JSON.stringify({ gym_id: gymId, t: timestamp, code });
  return Buffer.from(payload).toString('base64url');
}

/**
 * Validate a scanned QR token.
 */
export function validateQRToken(token: string): { valid: boolean; code?: string; gymId?: string; reason?: string } {
  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64url').toString());
    const { gym_id, code, t } = decoded;

    // Check timestamp (within 60 second window)
    const now = Math.floor(Date.now() / 1000);
    if (Math.abs(now - t) > 60) {
      return { valid: false, reason: 'expired_token' };
    }

    const verification = verifySync({ ...totpConfig, token: code });
    if (!verification.valid) {
      return { valid: false, reason: 'invalid_totp' };
    }

    return { valid: true, code, gymId: gym_id };
  } catch {
    return { valid: false, reason: 'invalid_token_format' };
  }
}
