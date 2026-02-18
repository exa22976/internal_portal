import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { db, firebaseConfig } from '../lib/firebase';
import { collection, onSnapshot, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { Link } from 'react-router-dom';

interface ManagedUser {
    uid: string;
    displayName: string;
    department: string;
    role: 'admin' | 'general';
}

const AdminUserManagement: React.FC = () => {
    const [users, setUsers] = useState<ManagedUser[]>([]);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [showAddForm, setShowAddForm] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);

    // 部署リストの自動生成
    const departments = useMemo(() => {
        const set = new Set(users.map(u => u.department).filter(Boolean));
        return Array.from(set).sort();
    }, [users]);

    // 新規追加用ステート
    const [newUserData, setNewUserData] = useState({
        email: '', password: '', displayName: '', department: '', role: 'general' as 'admin' | 'general'
    });
    const [isNewDeptMode, setIsNewDeptMode] = useState(false);

    // 編集時用の新規部署入力フラグ
    const [isEditNewDeptMode, setIsEditNewDeptMode] = useState(false);
    const [editDeptValue, setEditDeptValue] = useState('');

    useEffect(() => {
        const unsubscribe = onSnapshot(collection(db, "users"), (snapshot) => {
            const userList = snapshot.docs.map(doc => ({
                uid: doc.id,
                ...doc.data()
            })) as ManagedUser[];
            setUsers(userList);
            setLoading(false);
        });
        return unsubscribe;
    }, []);

    // アカウント発行処理
    const handleAddUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newUserData.email || !newUserData.password || !newUserData.displayName) {
            alert("必須項目が未入力です。");
            return;
        }
        setIsProcessing(true);
        const tempApp = initializeApp(firebaseConfig, "TempApp");
        const tempAuth = getAuth(tempApp);
        try {
            const userCredential = await createUserWithEmailAndPassword(tempAuth, newUserData.email, newUserData.password);
            await setDoc(doc(db, "users", userCredential.user.uid), {
                displayName: newUserData.displayName,
                department: newUserData.department || "未設定",
                role: newUserData.role,
                email: newUserData.email,
            });
            await signOut(tempAuth);
            alert(`「${newUserData.displayName}」さんを登録しました。`);
            setNewUserData({ email: '', password: '', displayName: '', department: '', role: 'general' });
            setIsNewDeptMode(false);
            setShowAddForm(false);
        } catch (e: any) {
            alert("エラー: " + e.message);
        } finally {
            setIsProcessing(false);
        }
    };

    const handleUpdate = async (uid: string, data: Partial<ManagedUser>) => {
        try {
            await updateDoc(doc(db, "users", uid), data);
            setEditingId(null);
            setIsEditNewDeptMode(false);
        } catch (e) {
            alert("更新に失敗しました");
        }
    };

    const startEditing = (user: ManagedUser) => {
        setEditingId(user.uid);
        setEditDeptValue(user.department);
        setIsEditNewDeptMode(false);
    };

    const handleDelete = async (uid: string, name: string) => {
        if (!window.confirm(`「${name}」さんの情報を削除しますか？`)) return;
        await deleteDoc(doc(db, "users", uid));
    };

    if (loading) return <div className="p-8 text-center text-gray-400">読み込み中...</div>;

    return (
        <div className="flex h-screen bg-slate-100 overflow-hidden font-sans">
            {/* サイドバー（共通メニュー） */}
            <aside className="w-64 bg-[#1d2088] text-white p-6 hidden md:flex flex-col shadow-xl">
                <h2 className="text-xl font-bold mb-8 border-b border-white/20 pb-4">管理パネル</h2>
                <nav className="space-y-2 flex-1 text-sm">
                    <Link to="/" className="block py-3 px-4 rounded hover:bg-white/10 transition">文書一覧</Link>
                    <Link to="/admin/post" className="block py-3 px-4 rounded hover:bg-white/10 transition">新規周知作成</Link>
                    <div className="py-3 px-4 rounded bg-[#22ac38] font-bold shadow-inner">ユーザー管理</div>
                </nav>
            </aside>

            {/* メインエリア */}
            <main className="flex-1 overflow-y-auto p-8">
                <div className="max-w-6xl mx-auto">
                    <header className="mb-8 flex justify-between items-end">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">ユーザー管理</h1>
                            <p className="text-sm text-gray-500">社員アカウントの発行と所属・権限の管理を行います。</p>
                        </div>
                        <button
                            onClick={() => setShowAddForm(!showAddForm)}
                            className="bg-[#22ac38] text-white px-6 py-2 rounded-lg font-bold shadow-md hover:bg-[#1e9631] transition-all"
                        >
                            {showAddForm ? "キャンセル" : "+ 新規アカウント発行"}
                        </button>
                    </header>

                    {/* 新規登録フォーム */}
                    {showAddForm && (
                        <div className="mb-8 bg-white p-6 rounded-2xl shadow-md border-2 border-[#22ac38]">
                            <h3 className="font-bold text-gray-700 mb-4">社員アカウントの新規発行</h3>
                            <form onSubmit={handleAddUser} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <input type="email" placeholder="メールアドレス" className="border rounded-lg p-3 text-sm focus:ring-2 focus:ring-[#22ac38] outline-none" value={newUserData.email} onChange={e => setNewUserData({ ...newUserData, email: e.target.value })} required />
                                    <input type="password" placeholder="パスワード" className="border rounded-lg p-3 text-sm focus:ring-2 focus:ring-[#22ac38] outline-none" value={newUserData.password} onChange={e => setNewUserData({ ...newUserData, password: e.target.value })} required />
                                    <input type="text" placeholder="社員氏名" className="border rounded-lg p-3 text-sm focus:ring-2 focus:ring-[#22ac38] outline-none" value={newUserData.displayName} onChange={e => setNewUserData({ ...newUserData, displayName: e.target.value })} required />
                                    <div className="flex gap-2">
                                        {isNewDeptMode ? (
                                            <input type="text" placeholder="新規部署名を入力" className="flex-1 border-2 border-orange-400 rounded-lg p-3 text-sm focus:outline-none" value={newUserData.department} onChange={e => setNewUserData({ ...newUserData, department: e.target.value })} autoFocus />
                                        ) : (
                                            <select className="flex-1 border rounded-lg p-3 text-sm bg-white outline-none" value={newUserData.department} onChange={e => setNewUserData({ ...newUserData, department: e.target.value })}>
                                                <option value="">部署を選択してください</option>
                                                {departments.map(d => <option key={d} value={d}>{d}</option>)}
                                            </select>
                                        )}
                                        <button type="button" onClick={() => { setIsNewDeptMode(!isNewDeptMode); setNewUserData({ ...newUserData, department: '' }); }} className="px-3 text-[10px] font-bold border rounded bg-slate-50 hover:bg-slate-100">
                                            {isNewDeptMode ? "リストから選ぶ" : "＋新規部署"}
                                        </button>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-bold text-gray-400">権限:</span>
                                        <select className="border rounded px-3 py-1 text-sm bg-white" value={newUserData.role} onChange={e => setNewUserData({ ...newUserData, role: e.target.value as 'admin' | 'general' })}>
                                            <option value="general">一般</option>
                                            <option value="admin">管理者</option>
                                        </select>
                                    </div>
                                    <button disabled={isProcessing} type="submit" className="bg-[#1d2088] text-white px-10 py-3 rounded-xl font-bold shadow-lg">
                                        {isProcessing ? "発行中..." : "アカウントを作成する"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* 一覧テーブル */}
                    <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b text-[10px] text-gray-400 uppercase tracking-widest">
                                <tr>
                                    <th className="px-6 py-4">氏名</th>
                                    <th className="px-6 py-4">部署</th>
                                    <th className="px-6 py-4">権限</th>
                                    <th className="px-6 py-4 text-right">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {users.map(u => (
                                    <tr key={u.uid} className="hover:bg-slate-50 transition-colors text-sm">
                                        {editingId === u.uid ? (
                                            <>
                                                <td className="px-6 py-4">
                                                    <input className="border rounded px-2 py-1 w-full outline-[#22ac38]" defaultValue={u.displayName} onBlur={(e) => handleUpdate(u.uid, { displayName: e.target.value })} />
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col gap-1">
                                                        {isEditNewDeptMode ? (
                                                            <input
                                                                className="border-2 border-orange-400 rounded px-2 py-1 w-full text-xs outline-none"
                                                                value={editDeptValue}
                                                                onChange={(e) => setEditDeptValue(e.target.value)}
                                                                placeholder="新規部署名"
                                                                autoFocus
                                                            />
                                                        ) : (
                                                            <select
                                                                className="border rounded px-2 py-1 w-full text-xs bg-white"
                                                                value={editDeptValue}
                                                                onChange={(e) => setEditDeptValue(e.target.value)}
                                                            >
                                                                {departments.map(d => <option key={d} value={d}>{d}</option>)}
                                                            </select>
                                                        )}
                                                        <button
                                                            onClick={() => setIsEditNewDeptMode(!isEditNewDeptMode)}
                                                            className="text-[9px] text-left text-blue-500 font-bold hover:underline"
                                                        >
                                                            {isEditNewDeptMode ? "既存リストから選択" : "＋新しい部署を入力"}
                                                        </button>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <select className="border rounded px-2 py-1 w-full font-bold text-xs" defaultValue={u.role} onChange={(e) => handleUpdate(u.uid, { role: e.target.value as 'admin' | 'general' })}>
                                                        <option value="general">一般</option>
                                                        <option value="admin">管理者</option>
                                                    </select>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <button onClick={() => handleUpdate(u.uid, { department: editDeptValue })} className="text-[#22ac38] font-bold px-3 py-1 bg-green-50 rounded">保存</button>
                                                </td>
                                            </>
                                        ) : (
                                            <>
                                                <td className="px-6 py-4 font-bold text-gray-700">{u.displayName}</td>
                                                <td className="px-6 py-4 text-gray-500">{u.department}</td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2 py-1 rounded text-[10px] font-black ${u.role === 'admin' ? 'bg-[#1d2088] text-white' : 'bg-slate-100 text-gray-500'}`}>
                                                        {u.role === 'admin' ? '管理者' : '一般'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right space-x-4">
                                                    <button onClick={() => startEditing(u)} className="text-blue-500 text-xs font-bold hover:underline">編集</button>
                                                    <button onClick={() => handleDelete(u.uid, u.displayName)} className="text-red-400 text-xs font-bold hover:underline">削除</button>
                                                </td>
                                            </>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminUserManagement;