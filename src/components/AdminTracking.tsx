import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { useAdminData } from '../hooks/useAdminData';
import { type Notice } from '../hooks/useNotices';
import { Link } from 'react-router-dom';

interface ReadRecord {
    userId: string;
    userName: string;
    readAt: any;
}

const AdminTracking: React.FC = () => {
    const [notices, setNotices] = useState<Notice[]>([]);
    const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(null);
    const [readUsers, setReadUsers] = useState<ReadRecord[]>([]);
    const { users, loading: usersLoading } = useAdminData();

    // 1. 全周知文書の取得
    useEffect(() => {
        const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
        return onSnapshot(q, (snapshot) => {
            const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notice));
            setNotices(docs);
            if (docs.length > 0 && !selectedNoticeId) setSelectedNoticeId(docs[0].id);
        });
    }, []);

    // 2. 選択された文書の既読レコード取得
    useEffect(() => {
        if (!selectedNoticeId) return;
        const q = query(collection(db, "read_status"), where("announcementId", "==", selectedNoticeId));
        return onSnapshot(q, (snapshot) => {
            const records = snapshot.docs.map(doc => doc.data() as ReadRecord);
            setReadUsers(records);
        });
    }, [selectedNoticeId]);

    // 3. 既読・未読の照合ロジック
    const stats = useMemo(() => {
        const notice = notices.find(n => n.id === selectedNoticeId);
        if (!notice || usersLoading) return { target: [], read: [], unread: [] };

        // 配信対象者を抽出（部署指定または個人指定）
        const targetUsers = users.filter(u =>
            (notice.targetDepartments?.includes("全社")) ||
            (notice.targetDepartments?.includes(u.department)) ||
            (notice.targetUserIds?.includes(u.uid))
        );

        const readIds = new Set(readUsers.map(r => r.userId));
        const readList = targetUsers.filter(u => readIds.has(u.uid));
        const unreadList = targetUsers.filter(u => !readIds.has(u.uid));

        return { target: targetUsers, read: readList, unread: unreadList };
    }, [notices, selectedNoticeId, readUsers, users, usersLoading]);

    const selectedNotice = notices.find(n => n.id === selectedNoticeId);

    return (
        <div className="flex h-screen bg-slate-100 overflow-hidden font-sans">
            {/* サイドバー */}
            <aside className="w-64 bg-[#1d2088] text-white p-6 hidden md:flex flex-col shadow-xl">
                <h2 className="text-xl font-bold mb-8 border-b border-white/20 pb-4 text-center">管理パネル</h2>
                <nav className="space-y-2 flex-1 text-sm">
                    <Link to="/" className="block py-3 px-4 rounded hover:bg-white/10 transition">文書一覧</Link>
                    <Link to="/admin/post" className="block py-3 px-4 rounded hover:bg-white/10 transition">新規周知作成</Link>
                    <div className="py-3 px-4 rounded bg-[#22ac38] font-bold shadow-inner text-center">既読トラッキング</div>
                </nav>
            </aside>

            {/* メイン：左側（文書リスト） */}
            <main className="w-80 bg-white border-r overflow-y-auto">
                <div className="p-4 border-b bg-slate-50">
                    <h3 className="font-bold text-gray-700">配信済み文書一覧</h3>
                </div>
                {notices.map(notice => (
                    <div
                        key={notice.id}
                        onClick={() => setSelectedNoticeId(notice.id)}
                        className={`p-4 border-b cursor-pointer transition-colors ${selectedNoticeId === notice.id ? 'bg-blue-50 border-r-4 border-[#1d2088]' : 'hover:bg-slate-50'
                            }`}
                    >
                        <p className="text-xs text-gray-400 mb-1">{notice.createdAt?.toDate().toLocaleDateString()}</p>
                        <h4 className="text-sm font-bold text-gray-800 line-clamp-2">{notice.title}</h4>
                    </div>
                ))}
            </main>

            {/* メイン：右側（詳細統計） */}
            <section className="flex-1 overflow-y-auto p-8">
                {selectedNotice ? (
                    <div className="max-w-4xl mx-auto">
                        <header className="mb-8">
                            <h2 className="text-2xl font-bold text-gray-800 mb-2">{selectedNotice.title}</h2>
                            <p className="text-sm text-gray-500">配信対象: {selectedNotice.targetDepartments?.join(', ') || '個人指定'}</p>
                        </header>

                        {/* 統計カード */}
                        <div className="grid grid-cols-3 gap-6 mb-10">
                            <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-gray-300">
                                <p className="text-xs font-bold text-gray-400 uppercase mb-1">対象人数</p>
                                <p className="text-3xl font-black text-gray-800">{stats.target.length}<span className="text-sm ml-1">名</span></p>
                            </div>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-[#22ac38]">
                                <p className="text-xs font-bold text-[#22ac38] uppercase mb-1">既読</p>
                                <p className="text-3xl font-black text-[#22ac38]">{stats.read.length}<span className="text-sm ml-1">名</span></p>
                            </div>
                            <div className="bg-white p-6 rounded-2xl shadow-sm border-b-4 border-red-400">
                                <p className="text-xs font-bold text-red-400 uppercase mb-1">未読（要督促）</p>
                                <p className="text-3xl font-black text-red-400">{stats.unread.length}<span className="text-sm ml-1">名</span></p>
                            </div>
                        </div>

                        {/* リスト表示 */}
                        <div className="grid grid-cols-2 gap-8">
                            {/* 未読者リスト */}
                            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                                <div className="bg-red-50 p-4 border-b border-red-100">
                                    <h5 className="text-red-700 font-bold flex justify-between items-center">
                                        未読者リスト
                                        <span className="text-xs bg-red-200 px-2 py-0.5 rounded-full">{stats.unread.length}</span>
                                    </h5>
                                </div>
                                <div className="divide-y max-h-[400px] overflow-y-auto">
                                    {stats.unread.map(u => (
                                        <div key={u.uid} className="p-3 flex justify-between items-center">
                                            <div>
                                                <p className="text-sm font-bold text-gray-800">{u.displayName}</p>
                                                <p className="text-[10px] text-gray-400">{u.department}</p>
                                            </div>
                                            <span className="text-[10px] text-red-400 font-bold bg-red-50 px-2 py-1 rounded">未確認</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* 既読者リスト */}
                            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
                                <div className="bg-green-50 p-4 border-b border-green-100">
                                    <h5 className="text-[#22ac38] font-bold flex justify-between items-center">
                                        既読者リスト
                                        <span className="text-xs bg-green-200 px-2 py-0.5 rounded-full">{stats.read.length}</span>
                                    </h5>
                                </div>
                                <div className="divide-y max-h-[400px] overflow-y-auto">
                                    {stats.read.map(u => {
                                        const record = readUsers.find(r => r.userId === u.uid);
                                        return (
                                            <div key={u.uid} className="p-3 flex justify-between items-center">
                                                <div>
                                                    <p className="text-sm font-bold text-gray-800">{u.displayName}</p>
                                                    <p className="text-[10px] text-gray-400">{u.department}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-[10px] text-[#22ac38] font-bold">既読</p>
                                                    <p className="text-[9px] text-gray-400">{record?.readAt?.toDate().toLocaleString()}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="h-full flex items-center justify-center text-gray-400">
                        文書を選択してください
                    </div>
                )}
            </section>
        </div>
    );
};

export default AdminTracking;