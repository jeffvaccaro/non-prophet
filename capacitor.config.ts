import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.webdad3solutionsllc.nonprophet',
  appName: 'Non-Prophet',
  webDir: 'dist',
  backgroundColor: '#14110f',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#14110f',
      overlaysWebView: false,
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#e3b341',
    },
  },
};

export default config;
