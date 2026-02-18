// src/lib/firebase.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// 環境変数（.env.local）からプロジェクトの設定を読み込む
export const firebaseConfig = {
    apiKey: "AIzaSyDpQm2KTfBaaxf7_8y2ijiAfurplkcn5js",
    authDomain: "internal-portal-sys.firebaseapp.com",
    projectId: "internal-portal-sys",
    storageBucket: "internal-portal-sys.firebasestorage.app",
    messagingSenderId: "948994221722",
    appId: "1:948994221722:web:5e01e742aadf46982d6123"
};

// Firebaseの初期化
const app = initializeApp(firebaseConfig);

// 他のファイル（ログイン画面や一覧画面）で使えるようにエクスポートする
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;