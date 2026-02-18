import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useNoticeDetail } from '../hooks/useNoticeDetail';
import { useAdminData } from '../hooks/useAdminData';

interface Props {
    user: { uid: string; displayName: string; role: 'admin' | 'general' };
}

const NoticeDetail: React.FC<Props> = ({ user }) => {
    const { id } = useParams<{ id: string }>();
    const { notice, isRead, loading, markAsRead } = useNoticeDetail(id || '', user.uid);

    const [readRecords, setReadRecords] = useState<any[]>([]);
    const { users, loading: usersLoading } = useAdminData();

    // 閲覧状況リストの表示フラグ
    const [isStatusOpen, setIsStatusOpen] = useState(false);

    useEffect(() => {
        if (user.role !== 'admin' || !id) return;
        const q = query(collection(db, "read_status"), where("announcementId", "==", id));
        return onSnapshot(q, (snapshot) => {
            setReadRecords(snapshot.docs.map(doc => doc.data()));
        });
    }, [id, user.role]);

    // 全対象者の詳細リスト（既読情報付き）を作成
    const targetUserStatusList = useMemo(() => {
        if (user.role !== 'admin' || !notice || usersLoading) return [];

        // 1. 配信対象者の抽出
        const targetUsers = users.filter(u =>
            notice.targetDepartments?.includes("全社") ||
            notice.targetDepartments?.includes(u.department) ||
            notice.targetUserIds?.includes(u.uid)
        );

        // 2. 既読レコードをUIDで引けるようにマップ化
        const readMap = new Map(readRecords.map(r => [r.userId, r.readAt]));

        // 3. 全対象者に既読日時を紐付ける
        return targetUsers.map(u => ({
            ...u,
            readAt: readMap.get(u.uid) || null
        })).sort((a, b) => {
            if (a.readAt && !b.readAt) return -1;
            if (!a.readAt && b.readAt) return 1;
            return 0;
        });
    }, [notice, users, readRecords, user.role, usersLoading]);

    const readCount = readRecords.length;
    const totalCount = targetUserStatusList.length;

    if (loading) return <div className="p-8 text-center text-gray-500">読み込み中...</div>;
    if (!notice) return <div className="p-8 text-center">文書が見つかりません。</div>;

    return (
        <div className="bg-white min-h-screen pb-32">
            {/* 1. ヘッダーエリア */}
            <div className="p-6 border-b border-gray-100 bg-slate-50/50">
                <div className="flex justify-between items-start mb-4">
                    <Link to="/" className="text-[#1d2088] text-sm font-bold">← 一覧へ戻る</Link>

                    {/* 管理者用：閲覧状況確認ボタン */}
                    {user.role === 'admin' && (
                        <button
                            onClick={() => setIsStatusOpen(!isStatusOpen)}
                            className="bg-[#1d2088] text-white px-4 py-2 rounded-full text-xs font-bold shadow-md hover:opacity-90 transition-all flex items-center"
                        >
                            📊 閲覧状況（{readCount} / {totalCount}）
                            <span className="ml-2">{isStatusOpen ? '▲' : '▼'}</span>
                        </button>
                    )}
                </div>

                <h1 className="text-2xl font-bold text-gray-900 mb-2">{notice.title}</h1>
                <div className="flex justify-between text-[10px] text-gray-500">
                    <span>配信者: {notice.authorName}</span>
                    <span>{notice.createdAt?.toDate().toLocaleDateString()}</span>
                </div>
            </div>

            {/* 2. 閲覧状況詳細リスト（ボタンクリックで展開） */}
            {isStatusOpen && user.role === 'admin' && (
                <div className="bg-blue-50 border-b border-blue-100 animate-in slide-in-from-top duration-300">
                    <div className="max-w-2xl mx-auto p-6">
                        <h3 className="text-sm font-black text-[#1d2088] mb-4 flex justify-between">
                            <span>閲覧状況</span>
                        </h3>
                        <div className="bg-white rounded-xl border border-blue-200 overflow-hidden shadow-sm">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 border-b border-blue-100 text-[10px] text-gray-400 uppercase">
                                    <tr>
                                        <th className="px-4 py-2">氏名 / 部署</th>
                                        <th className="px-4 py-2 text-right">閲覧日時</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {targetUserStatusList.map(u => (
                                        <tr key={u.uid} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-4 py-3">
                                                <div className="font-bold text-gray-800">{u.displayName}</div>
                                                <div className="text-[10px] text-gray-400">{u.department}</div>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {u.readAt ? (
                                                    <div className="text-[#22ac38]">
                                                        <p className="text-[11px] font-bold">既読</p>
                                                        <p className="text-[10px] opacity-70">
                                                            {u.readAt.toDate().toLocaleDateString()} {u.readAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <span className="text-red-400 text-[10px] font-bold bg-red-50 px-2 py-1 rounded">未読</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* 3. 文書本文・メディアエリア */}
            <div className="p-6 max-w-2xl mx-auto space-y-6">
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">{notice.content}</p>

                {notice.imageUrl && (
                    <div className="rounded-xl overflow-hidden border shadow-sm">
                        <img src={notice.imageUrl} alt="添付" className="w-full" />
                    </div>
                )}

                {notice.pdfUrl && (
                    <a href={notice.pdfUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center p-4 bg-slate-100 rounded-xl font-bold text-[#1d2088] hover:bg-slate-200 transition-colors">
                        📄 添付PDF資料を開く
                    </a>
                )}
            </div>

            {/* 4. 一般ユーザー用：確認ボタン（固定） */}
            <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-md border-t shadow-[0_-5px_15px_rgba(0,0,0,0.05)] z-20">
                <div className="max-w-2xl mx-auto">
                    {isRead ? (
                        <div className="w-full py-4 text-center text-[#22ac38] font-bold border-2 border-[#22ac38] rounded-xl bg-green-50">
                            ✓ 内容を確認しました
                        </div>
                    ) : (
                        <button
                            onClick={() => markAsRead(user.displayName)}
                            className="w-full bg-[#22ac38] text-white py-4 rounded-xl font-bold text-lg hover:brightness-95 active:scale-[0.98] transition-all"
                        >
                            内容を確認しました
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default NoticeDetail;