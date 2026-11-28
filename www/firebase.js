import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
    initializeFirestore,
    getFirestore,
    persistentLocalCache,
    persistentMultipleTabManager,
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyBskxCjh93LyX7G0g_U5KtdTkbnJ7pUYbc",
    authDomain: "hard-line-v3.firebaseapp.com",
    projectId: "hard-line-v3",
    storageBucket: "hard-line-v3.firebasestorage.app",
    messagingSenderId: "655285227110",
    appId: "1:655285227110:web:2b9ba0bcb7389bd3da67a7"
};

const app = initializeApp(firebaseConfig);

let db;
try {
    db = initializeFirestore(app, {
        localCache: persistentLocalCache({
            tabManager: persistentMultipleTabManager()
        })
    });
} catch (err) {
    // Fallback if browser blocks IndexedDB (e.g. Private/Incognito mode)
    db = getFirestore(app);
}

const auth = getAuth(app);
const personnelCol = collection(db, "hardline_personnel");

export {
    db,
    auth,
    personnelCol,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
};
