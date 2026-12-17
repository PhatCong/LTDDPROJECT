import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyCz8ETwjjy0C9OryS0b5dzUKqCFxFTqzL0',
  authDomain: 'ltddproject.firebaseapp.com',
  projectId: 'ltddproject',
  storageBucket: 'ltddproject.firebasestorage.app',
  messagingSenderId: '909610363823',
  appId: '1:909610363823:web:30b7edadd09d1b8e989d5a',
  measurementId: 'G-NFDCMWY0W0',
};

export const isFirebaseConfigured =
  !!firebaseConfig.apiKey &&
  !firebaseConfig.apiKey.startsWith('YOUR_') &&
  !firebaseConfig.projectId.startsWith('YOUR_');

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

let db;
try {
  db = initializeFirestore(app, {
    experimentalForceLongPolling: true,
    useFetchStreams: false,
  });
} catch (e) {
  // Fast Refresh có thể gọi lại file này: dùng lại instance đã tạo.
  db = getFirestore(app);
}

export { db };
