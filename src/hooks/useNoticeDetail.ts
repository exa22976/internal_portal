import { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export const useNoticeDetail = (noticeId: string, userId: string) => {
    const [notice, setNotice] = useState<any>(null);
    const [isRead, setIsRead] = useState(false);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDetail = async () => {
            // 1. 文書詳細の取得
            const docRef = doc(db, "announcements", noticeId);
            const docSnap = await getDoc(docRef);
            if (docSnap.exists()) {
                setNotice({ id: docSnap.id, ...docSnap.data() });
            }

            // 2. 既読状態のチェック [cite: 32, 33]
            const readRef = doc(db, "read_status", `${noticeId}_${userId}`);
            const readSnap = await getDoc(readRef);
            if (readSnap.exists()) {
                setIsRead(true);
            }
            setLoading(false);
        };
        fetchDetail();
    }, [noticeId, userId]);

    // 「内容を確認しました」ボタンが押された時の処理 [cite: 30, 42]
    const markAsRead = async (userName: string) => {
        const readRef = doc(db, "read_status", `${noticeId}_${userId}`);
        await setDoc(readRef, {
            announcementId: noticeId,
            userId: userId,
            userName: userName,
            readAt: serverTimestamp() // 既読日時を記録 [cite: 30]
        });
        setIsRead(true);
    };

    return { notice, isRead, loading, markAsRead };
};