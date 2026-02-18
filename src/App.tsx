import React, { useEffect, useState, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from './lib/firebase';
import AdminTracking from './components/AdminTracking';
const AdminUserManagement = lazy(() => import('./components/AdminUserManagement'));

// コンポーネントのインポート
import Login from './components/Login';
import NoticeList from './components/NoticeList';
import NoticeDetail from './components/NoticeDetail';
import AdminPost from './components/AdminPost';

// 1. ユーザー情報の型定義（エラー TS6196 の解消）
interface UserProfile {
  uid: string;
  displayName: string;
  role: 'admin' | 'general';
  department: string;
}

const App: React.FC = () => {
  // 2. 状態管理を UserProfile に統一（エラー TS2552 の解消）
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Firestoreからユーザー権限などを取得
        const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data();
          setProfile({
            uid: firebaseUser.uid,
            displayName: data.displayName || '未設定社員',
            role: data.role || 'general',
            department: data.department || '未所属'
          });
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) return <div className="flex h-screen items-center justify-center">起動中...</div>;

  return (
    <Router>
      <Suspense fallback={<div className="flex h-screen items-center justify-center text-gray-400">読み込み中...</div>}>
        <Routes>
          {!profile ? (
            <Route path="*" element={<Login />} />
          ) : (
            <>
              {/* 3. NoticeListにuserプロップを渡す（エラー TS2741 の解消） */}
              <Route path="/" element={<NoticeList user={profile} />} />

              <Route path="/notice/:id" element={<NoticeDetail user={profile} />} />

              {/* 4. AdminPostにuserプロップを渡す（エラー TS2741 の解消） */}
              {profile.role === 'admin' && (
                <>
                  <Route path="/admin/post" element={<AdminPost user={profile} />} />
                  <Route path="/admin/tracking" element={<AdminTracking />} />
                  <Route path="/admin/users" element={<AdminUserManagement />} />
                </>
              )}

              <Route path="*" element={<Navigate to="/" />} />
            </>
          )}
        </Routes>
      </Suspense>
    </Router>
  );
};

export default App;