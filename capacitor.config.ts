import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.armazerunner.app',
  appName: 'AR Maze Runner',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Enable permissions for camera and sensors
    cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#101923',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
