import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'org.furma.app',
  appName: 'FURMA',
  webDir: 'dist',
  backgroundColor: '#1a1712',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#1a1712',
      androidSplashResourceName: 'splash',
      showSpinner: false,
    },
  },
};

export default config;
