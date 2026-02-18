// src/components/Login.tsx
import React, { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../lib/firebase';

const Login: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await signInWithEmailAndPassword(auth, email, password); // [cite: 16]
            // ログイン成功後の遷移処理（後述）
        } catch (err: any) {
            setError('メールアドレスまたはパスワードが正しくありません。');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
            {/* 副色の紺（#1d2088）をカードのアクセントに使用  */}
            <div className="max-w-md w-full bg-white rounded-lg shadow-xl overflow-hidden border-t-8 border-secondary">
                <div className="p-8">
                    <h2 className="text-2xl font-bold text-center text-secondary mb-8">
                        社内周知システム ログイン
                    </h2>

                    <form onSubmit={handleLogin} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-gray-700">メールアドレス</label>
                            <input
                                type="email"
                                required
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700">パスワード</label>
                            <input
                                type="password"
                                required
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                            />
                        </div>

                        {error && <p className="text-red-500 text-sm">{error}</p>}

                        {/* 主色の緑（#22ac38）をログインボタンに使用 [cite: 47] */}
                        <button
                            type="submit"
                            className="w-full bg-primary text-white font-bold py-3 rounded-md hover:opacity-90 transition-opacity"
                        >
                            ログイン
                        </button>
                    </form>

                    <p className="mt-6 text-center text-xs text-gray-400">
                        https://internal-portal.csyam.com/ [cite: 10]
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;