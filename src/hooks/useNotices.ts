import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, where, or } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface Notice {
    id: string;
    title: string;
    authorName: string;
    createdAt: any;
    content: string;
    targetDepartments?: string[];
    targetUserIds?: string[];
}

// 引数にユーザー情報を追加
export const useNotices = (user: { uid: string; department: string; role: string }) => {
    const [notices, setNotices] = useState<Notice[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user.uid) return;

        let q;
        if (user.role === 'admin') {
            // 管理者は「全ての文書」を見ることができる
            q = query(collection(db, "announcements"), orderBy("createdAt", "desc"));
        } else {
            // 一般社員は「自分の部署」「全社」「自分個人宛」のいずれかに該当するものだけ取得
            // Firestoreの or クエリを使用してフィルタリング
            q = query(
                collection(db, "announcements"),
                or(
                    where("targetDepartments", "array-contains", user.department),
                    where("targetDepartments", "array-contains", "全社"),
                    where("targetUserIds", "array-contains", user.uid)
                ),
                orderBy("createdAt", "desc")
            );
        }

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const docs = querySnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            })) as Notice[];
            setNotices(docs);
            setLoading(false);
        }, (error) => {
            console.error("Firestore Query Error:", error);
            setLoading(false);
        });

        return unsubscribe;
    }, [user.uid, user.department, user.role]);

    return { notices, loading };
};