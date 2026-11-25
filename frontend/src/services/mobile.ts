import { Capacitor } from '@capacitor/core';
import { Geolocation } from '@capacitor/geolocation';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';

export interface MobileLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  source: 'native_gps' | 'web_gps' | 'fallback';
}

export interface CapturedMedia {
  format: string;
  dataUrl?: string;
  path?: string;
  webPath?: string;
}

export const mobileService = {
  isNative(): boolean {
    return Capacitor.isNativePlatform();
  },

  async getCoordinates(): Promise<MobileLocation> {
    // 1. Try native Capacitor Geolocation
    if (Capacitor.isPluginAvailable('Geolocation')) {
      try {
        const hasPermission = await Geolocation.checkPermissions();
        if (hasPermission.location !== 'granted') {
          await Geolocation.requestPermissions();
        }
        const pos = await Geolocation.getCurrentPosition({
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 3000,
        });
        return {
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          source: 'native_gps',
        };
      } catch (err) {
        console.warn('Native geolocation failed, falling back to Web API:', err);
      }
    }

    // 2. Try Web Geolocation API
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      try {
        const webPos = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: true,
            timeout: 8000,
            maximumAge: 10000,
          });
        });
        return {
          latitude: webPos.coords.latitude,
          longitude: webPos.coords.longitude,
          accuracy: webPos.coords.accuracy,
          source: 'web_gps',
        };
      } catch (err) {
        console.warn('Web geolocation failed, applying Ethiopian reference coordinates:', err);
      }
    }

    // 3. Fallback to Ambo Kebele 02 community ground reference
    return {
      latitude: 8.9806,
      longitude: 37.8532,
      accuracy: 10,
      source: 'fallback',
    };
  },

  async takePhoto(): Promise<CapturedMedia | null> {
    if (Capacitor.isPluginAvailable('Camera')) {
      try {
        const photo = await Camera.getPhoto({
          quality: 90,
          allowEditing: false,
          resultType: CameraResultType.Uri,
          source: CameraSource.Camera,
        });
        return {
          format: photo.format,
          path: photo.path,
          webPath: photo.webPath,
        };
      } catch (err) {
        console.warn('Capacitor camera failed or was canceled:', err);
        return null;
      }
    }
    return null;
  },
};
