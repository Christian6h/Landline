import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
// Import these for persistent login
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReactNativePersistence, initializeAuth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyAjdYA6A3MTscznOJnmii3PAvMPPl50vbw",
  authDomain: "landline-45a5d.firebaseapp.com",
  projectId: "landline-45a5d",
  storageBucket: "landline-45a5d.firebasestorage.app", // Matches your .app bucket
  messagingSenderId: "133048540749",
  appId: "1:133048540749:web:b7d0b5eb9e86c208f94604",
  measurementId: "G-D8JQKQE7KD"
};

const app = initializeApp(firebaseConfig);

// Initialize Auth with AsyncStorage so you STAY logged in
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage)
});

export const db = getFirestore(app);
export const storage = getStorage(app);