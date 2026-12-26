/**
 * Recovera — Firebase Configuration
 * Replace the placeholder values below with your Firebase project config from:
 * Firebase Console -> Project Settings -> General -> Your apps -> Web app
 *
 * Leave as placeholders to keep using the built-in Node.js API / local backup.
 */

const DEFAULT_CONFIG = {
  apiKey: 'YOUR_FIREBASE_API_KEY',
  authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  projectId: 'YOUR_PROJECT_ID',
  storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  appId: 'YOUR_APP_ID',
};

export const FIREBASE_CONFIG =
  (typeof window !== 'undefined' && window.__RECOVERA_FIREBASE_CONFIG__) || DEFAULT_CONFIG;

export function isFirebaseConfigured(config = FIREBASE_CONFIG) {
  if (!config || typeof config !== 'object') return false;
  const required = ['apiKey', 'authDomain', 'projectId', 'appId'];
  return required.every((key) => {
    const val = String(config[key] || '').trim();
    return val.length > 0 && !val.startsWith('YOUR_');
  });
}
