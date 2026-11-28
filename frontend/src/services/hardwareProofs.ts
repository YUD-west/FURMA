export interface GeoProof {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  isMockLocation: boolean;
  timestamp: number;
}

export interface MediaDigestProof {
  sha256Hash: string;
  sizeBytes: number;
  timestamp: number;
  mimeType: string;
}

export class HardwareProofService {
  /**
   * Computes authentic client-side SHA-256 hash of photos or video files using Web Crypto API
   */
  public async computeMediaDigest(file: Blob): Promise<MediaDigestProof> {
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const sha256Hash = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');

    return {
      sha256Hash,
      sizeBytes: file.size,
      timestamp: Date.now(),
      mimeType: file.type || 'application/octet-stream',
    };
  }

  /**
   * Validates GPS location and detects mock/spoofed coordinates
   */
  public validateLocation(coords: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    isMock?: boolean;
  }): { isValid: boolean; reason?: string } {
    // 1. Boundary check: Ethiopia coordinate bounding box
    // Lat: 3.4° N to 15.0° N, Lng: 33.0° E to 48.0° E
    if (coords.latitude < 3.0 || coords.latitude > 15.0 || coords.longitude < 32.5 || coords.longitude > 48.5) {
      return {
        isValid: false,
        reason: 'GPS coordinates fall outside the jurisdiction of Ethiopia water infrastructure boundaries.',
      };
    }

    // 2. Mock location check
    if (coords.isMock === true) {
      return {
        isValid: false,
        reason: 'Mock location detected! Verification requires authentic device hardware GPS.',
      };
    }

    // 3. Accuracy check (within 150 meters)
    if (coords.accuracy && coords.accuracy > 150) {
      return {
        isValid: false,
        reason: `GPS accuracy is too low (±${Math.round(coords.accuracy)}m). Move to an open area with clear satellite visibility.`,
      };
    }

    return { isValid: true };
  }

  /**
   * Validates that media was captured recently to prevent replay attacks
   */
  public isTimestampFresh(timestampMs: number, maxAgeMinutes: number = 30): boolean {
    const ageMs = Date.now() - timestampMs;
    return ageMs >= 0 && ageMs <= maxAgeMinutes * 60 * 1000;
  }
}

export const hardwareProof = new HardwareProofService();
