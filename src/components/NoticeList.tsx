import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useNotices, type Notice } from '../hooks/useNotices';
import { auth } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRightFromBracket } from '@fortawesome/free-solid-svg-icons';

interface Props {
    user: { uid: string; displayName: string; role: 'admin' | 'general'; department: string };
}

const NoticeList: React.FC<Props> = ({ user }) => {
    // ユーザー情報をフックに渡してフィルタリングを有効にする
    const { notices, loading } = useNotices(user);
    const [searchTerm, setSearchTerm] = useState('');
    const [readStatus, setReadStatus] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (!user.uid) return;
        const q = query(collection(db, "read_status"), where("userId", "==", user.uid));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const status: Record<string, boolean> = {};
            snapshot.docs.forEach(doc => {
                status[doc.data().announcementId] = true;
            });
            setReadStatus(status);
        });
        return () => unsubscribe();
    }, [user.uid]);

    const handleLogout = () => {
        if (window.confirm("ログアウトしますか？")) {
            signOut(auth);
        }
    };

    const filteredNotices = notices.filter((notice: Notice) =>
        notice.title.includes(searchTerm) || notice.content.includes(searchTerm)
    );

    if (loading) return (
        <div className="flex h-screen items-center justify-center bg-slate-50">
            <div className="text-gray-400 animate-pulse font-bold">情報を取得中...</div>
        </div>
    );

    return (
        <div className="bg-slate-50 min-h-screen pb-24">
            <header className="bg-[#1d2088] text-white p-4 sticky top-0 z-10 shadow-md flex justify-between items-center px-6">
                <h1 className="text-lg font-bold">社内周知ポータル</h1>
                <div className="flex items-center gap-4">
                    <div className="text-[10px] text-right">
                        <p>{user.department}</p>
                        <p className="font-bold">{user.displayName} さん</p>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="hover:text-red-400 transition-colors p-2"
                        title="ログアウト"
                    >
                        <FontAwesomeIcon icon={faArrowRightFromBracket} size="lg" />
                    </button>
                </div>
            </header>

            <main className="p-4 max-w-2xl mx-auto">
                <div className="mb-6">
                    <input
                        type="text"
                        placeholder="キーワードで周知を検索..."
                        className="w-full p-4 rounded-2xl border-none shadow-sm focus:ring-2 focus:ring-[#22ac38] outline-none text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="space-y-3">
                    {filteredNotices.length === 0 ? (
                        <div className="text-center py-20 text-gray-400 text-sm">
                            現在、あなた宛ての周知事項はありません。
                        </div>
                    ) : (
                        filteredNotices.map((notice: Notice) => (
                            <Link to={`/notice/${notice.id}`} key={notice.id} className="block transition-transform active:scale-95">
                                <div className="bg-white p-5 rounded-2xl shadow-sm border-l-[6px] border-[#22ac38] relative overflow-hidden">
                                    <div className="flex justify-between items-start mb-3">
                                        {readStatus[notice.id] ? (
                                            <span className="text-gray-400 text-[10px] px-2 py-1 rounded-md bg-gray-50 border border-gray-100">既読</span>
                                        ) : (
                                            <span className="bg-[#22ac38] text-white text-[10px] px-2 py-1 rounded-md font-black animate-bounce">未読</span>
                                        )}
                                        <span className="text-gray-400 text-[10px]">{notice.createdAt?.toDate().toLocaleDateString()}</span>
                                    </div>
                                    <h2 className="text-[15px] font-bold text-gray-800 mb-1 leading-snug">{notice.title}</h2>
                                    <div className="flex items-center text-[11px] text-gray-500">
                                        <span className="bg-slate-100 px-2 py-0.5 rounded mr-2">{notice.authorName}</span>
                                        {notice.targetDepartments?.includes("全社") && <span className="text-[#1d2088]">#全社共通</span>}
                                    </div>
                                </div>
                            </Link>
                        ))
                    )}
                </div>
            </main>

            {user.role === 'admin' && (
                <Link
                    to="/admin/post"
                    className="fixed bottom-8 right-8 w-16 h-16 bg-[#22ac38] text-white rounded-full shadow-2xl flex items-center justify-center text-3xl hover:scale-110 active:scale-90 transition-all z-20 border-4 border-white"
                >
                    <span>+</span>
                </Link>
            )}
        </div>
    );
};

export default NoticeList;