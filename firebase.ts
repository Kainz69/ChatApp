import AsyncStorage from "@react-native-async-storage/async-storage";
import { initializeApp } from "firebase/app";

import {
  createUserWithEmailAndPassword,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  addDoc,
  collection,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

// Konfigurasi Project Kamu
const firebaseConfig = {
  apiKey: "AIzaSyBm8tgaKiG-ik-0ER9lbxcKbGT15BXm6cE",
  authDomain: "chatapp-2a551.firebaseapp.com",
  projectId: "chatapp-2a551",
  storageBucket: "chatapp-2a551.firebasestorage.app",
  messagingSenderId: "1017941345714",
  appId: "1:1017941345714:web:76bbcaca49e801bff1d0ab",
  measurementId: "G-6765Y9B1C5",
};

// 1. Initialize App
const app = initializeApp(firebaseConfig);

// 2. Initialize Auth dengan PERSISTENCE (Agar Login Awet)
let auth;

try {
  // Kita coba cara paling ampuh untuk HP (AsyncStorage)
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch (e) {
  // Kalau cara di atas error (misal karena versi library), kita pakai fallback aman
  auth = getAuth(app);
}

// 3. Initialize Firestore
const db = getFirestore(app);
const messagesCollection = collection(db, "messages");

export {
  addDoc,
  auth,
  createUserWithEmailAndPassword,
  db,
  messagesCollection,
  onAuthStateChanged,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  signInWithEmailAndPassword,
  signOut,
};
