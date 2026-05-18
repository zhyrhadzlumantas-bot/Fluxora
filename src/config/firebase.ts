import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth, initializeAuth } from 'firebase/auth';
// @ts-ignore
import { getReactNativePersistence } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: "AIzaSyANm4GDncZNUXH9mXJNQoiC8HGog1WPez8",
  authDomain: "budgify-52faf.firebaseapp.com",
  projectId: "budgify-52faf",
  storageBucket: "budgify-52faf.firebasestorage.app",
  messagingSenderId: "886601928956",
  appId: "1:886601928956:web:56be33c07db22e960ac779",
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Auth with AsyncStorage persistence for React Native, plain getAuth for web
let auth: any;
if (Platform.OS === 'web') {
  auth = getAuth(app);
} else {
  try {
    // @ts-ignore
    auth = initializeAuth(app, {
      // @ts-ignore
      persistence: getReactNativePersistence(AsyncStorage)
    });
  } catch (e) {
    auth = getAuth(app);
  }
}

const db = getFirestore(app);
const storage = getStorage(app);

export { app, auth, db, storage };
