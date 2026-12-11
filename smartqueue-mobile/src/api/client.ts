import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
// Safely load Constants if expo-constants is installed
let Constants: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Constants = require('expo-constants');
  if (Constants && Constants.default) {
    Constants = Constants.default;
  }
} catch {
  // expo-constants is optional
}

export const getBaseUrl = (): string => {
  const envUrl = typeof process !== 'undefined' && process.env ? process.env.EXPO_PUBLIC_API_URL?.trim() : undefined;

  // If envUrl is a remote production HTTPS URL, use it directly
  if (envUrl && envUrl.startsWith('https://')) {
    return envUrl;
  }

  // In Expo Go / Development, derive the host IP directly from Metro bundler hostUri.
  // This ensures changing Wi-Fi networks will NEVER cause "AxiosError: Network Error".
  const hostUri =
    Constants?.expoConfig?.hostUri ||
    Constants?.manifest?.debuggerHost ||
    Constants?.manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      return `http://${ip}:8080`;
    }
    if ((ip === 'localhost' || ip === '127.0.0.1') && Platform.OS === 'android') {
      return envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')
        ? envUrl
        : 'http://10.0.2.2:8080';
    }
  }

  if (envUrl) {
    return envUrl;
  }

  // Fallback for Android emulator vs local host
  return Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';
};

const apiClient = axios.create({
  baseURL: getBaseUrl(),
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

apiClient.interceptors.request.use(
  async (config) => {
    config.baseURL = getBaseUrl();
    let token = null;
    try {
      const url = config.url || '';
      const isPublicAuthRoute =
        url.includes('/api/v1/auth/') ||
        url.includes('/api/shop-owners/') ||
        url.includes('/api/v1/public/');

      if (!isPublicAuthRoute) {
        // Match customer endpoints
        if (url.includes('/customer/') || url.includes('/dashboard/customer/')) {
          token = await SecureStore.getItemAsync('customerToken');
        }
        // Match owner endpoints
        else if (url.includes('/owner/')) {
          token = await SecureStore.getItemAsync('ownerToken');
        }
        // Fallback: try both
        else {
          token = (await SecureStore.getItemAsync('ownerToken')) || (await SecureStore.getItemAsync('customerToken'));
        }
      }
    } catch (e) {
      console.warn('Error reading secure token:', e);
    }

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      try {
        await SecureStore.deleteItemAsync('customerToken');
        await SecureStore.deleteItemAsync('ownerToken');
      } catch (e) {
        console.warn('Error clearing tokens on 401:', e);
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
