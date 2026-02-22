// This file acts as our "Database Layer". 
// Right now, it's still using LocalStorage so the site continues to work immediately.
// TO USE FIREBASE: 
// 1. Uncomment the Firebase imports and initialization below
// 2. Paste your config keys from console.firebase.google.com
// 3. Swap the localStorage logic with Firebase get/set calls.

/*
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getDatabase, ref, set, get, child } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_AUTH_DOMAIN",
  databaseURL: "YOUR_DATABASE_URL",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
*/

// --- LocalStorage Fallback DB ---
const DB = {
    getProducts: async () => {
        return JSON.parse(localStorage.getItem('products') || '[]');
    },
    setProducts: async (products) => {
        localStorage.setItem('products', JSON.stringify(products));
    },
    getCategories: async () => {
        return JSON.parse(localStorage.getItem('categories') || '[]');
    },
    setCategories: async (categories) => {
        localStorage.setItem('categories', JSON.stringify(categories));
    }
};
