import React, { useState } from 'react';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { Link, useNavigate } from 'react-router-dom';
import { useAdminData } from '../hooks/useAdminData';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faArrowRightFromBracket, faCloudUploadAlt, faPaperPlane } from '@fortawesome/free-solid-svg-icons';


interface Props {
    user: { uid: string; displayName: string; role: 'admin' | 'general'; department: string };
}

const AdminPost: React.FC<Props> = ({ user }) => {
    const navigate = useNavigate();
    const { users, departments } = useAdminData();

    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [pdfFile, setPdfFile] = useState<File | null>(null);
    const [selectedDepts, setSelectedDepts] = useState<string[]>([]);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [isPublishing, setIsPublishing] = useState(false);

    const handleLogout = () => {
        if (window.confirm("ログアウトしますか？")) {
            signOut(auth);
        }
    };

    const toggleAllDepts = () => {
        if (selectedDepts.length === departments.length) {
            setSelectedDepts([]);
        } else {
            setSelectedDepts([...departments]);
        }
    };

    const toggleDept = (dept: string) => {
        setSelectedDepts(prev =>
            prev.includes(dept) ? prev.filter(d => d !== dept) : [...prev, dept]
        );
    };

    const toggleUser = (uid: string) => {
        setSelectedUserIds(prev =>
            prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
        );
    };

    const handlePublish = async () => {

        setIsPublishing(true);

        try {
            let imageUrl = '';
            let pdfUrl = '';



            if (imageFile) {
                const formData = new FormData();
                formData.append('file', imageFile);
                formData.append('type', 'images');

                const res = await fetch("https://internal-portal.csyam.com/api/upload.php", {
                    method: "POST",
                    body: formData,
                });

                const errorText = await res.text();
                console.log("PHPからの生メッセージ:", errorText);

                const data = await res.json();
                if (data.status === 'success') imageUrl = data.url;
            }

            if (pdfFile) {
                const formData = new FormData();
                formData.append('file', pdfFile);
                formData.append('type', 'pdfs');

                const res = await fetch("https://internal-portal.csyam.com/api/upload.php", {
                    method: "POST",
                    body: formData,
                });

                const errorText = await res.text();
                console.log("PHPからの生メッセージ:", errorText);

                const data = await res.json();
                if (data.status === 'success') pdfUrl = data.url;
            }

            // 3. Firestoreへ保存
            await addDoc(collection(db, "announcements"), {
                title,
                content,
                imageUrl,
                pdfUrl,
                targetDepartments: selectedDepts,
                targetUserIds: selectedUserIds,
                authorName: user.displayName,
                createdAt: serverTimestamp(),
            });

            // 4. 通知メールの送信（エックスサーバーのPHP APIを叩く）
            const targetEmails = users
                .filter(u =>
                    selectedDepts.includes("全社") ||
                    selectedDepts.includes(u.department) ||
                    selectedUserIds.includes(u.uid)
                )
                .map(u => (u as any).email) // Userモデルにemailが含まれている前提
                .filter(email => !!email);

            // console.log("送信対象メールアドレス:", targetEmails);

            if (targetEmails.length > 0) {
                const mailRes = await fetch("https://internal-portal.csyam.com/api/send_mail.php", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        to: targetEmails,
                        subject: `【社内周知】${title}`,
                        body: `新しい周知事項が投稿されました。\n\nタイトル: ${title}\n投稿者: ${user.displayName}\n\n詳細はポータルを確認してください。`
                    })
                });

                // mailRes が定義されていれば、ここでのエラーは消えます
                const mailResult = await mailRes.json();
                console.log("メール送信結果:", mailResult);
            } else {
                console.warn("宛先リストが空のためメール送信をスキップしました。");
            }

            alert("周知文書の公開とメール通知が完了しました。");
            navigate("/");
        } catch (error) {
            console.error("アップロードエラー:", error);
            alert("配信中にエラーが発生しました。コンソールを確認してください。");
        } finally {
            // ★重要：成功しても失敗しても、必ず「配信中」の状態を解除する
            setIsPublishing(false);
        }
    };

    return (
        <div className="flex h-screen bg-[#f1f5f9] overflow-hidden font-sans">
            {/* 左サイドバー */}
            <aside className="w-64 bg-[#1d2088] text-white p-6 hidden md:flex flex-col shadow-xl">
                <h2 className="text-xl font-bold mb-8 border-b border-white/20 pb-4 text-center">管理パネル</h2>
                <nav className="space-y-2 flex-1 text-sm">
                    <Link to="/" className="block py-3 px-4 rounded hover:bg-white/10 transition">文書一覧</Link>
                    <div className="py-3 px-4 rounded bg-[#22ac38] font-bold shadow-inner">新規周知作成</div>
                    <Link to="/admin/users" className="block py-3 px-4 rounded hover:bg-white/10 transition">ユーザー管理</Link>
                </nav>
            </aside>

            <main className="flex-1 flex flex-col overflow-hidden">
                {/* ヘッダー */}
                <header className="h-16 bg-white border-b flex items-center justify-between px-8 shadow-sm z-10">
                    <div className="flex items-center gap-2 text-[#1d2088]">
                        <span className="font-black tracking-tighter text-xl">周知文書の投稿</span>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-[10px] text-right">
                            <p className="text-gray-400 leading-none">{user.department}</p>
                            <p className="font-bold text-gray-700 leading-tight">{user.displayName} さん</p>
                        </div>
                        <button onClick={handleLogout} className="text-gray-400 hover:text-red-500 transition-colors p-2">
                            <FontAwesomeIcon icon={faArrowRightFromBracket} size="lg" />
                        </button>
                    </div>
                </header>

                {/* メインコンテンツエリア */}
                <div className="flex-1 flex overflow-hidden">
                    {/* 左カラム：内容入力 */}
                    <div className="flex-1 overflow-y-auto p-8">
                        <div className="max-w-2xl mx-auto space-y-6">
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase mb-1 tracking-widest">周知タイトル</label>
                                <input
                                    type="text"
                                    className="w-full text-xl font-bold border-b-2 border-gray-200 focus:border-[#1d2088] outline-none pb-2 transition-all"
                                    value={title}
                                    onChange={e => setTitle(e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-black text-gray-400 uppercase mb-1 tracking-widest">本文</label>
                                <textarea
                                    placeholder="周知する内容を具体的に入力してください..."
                                    className="w-full h-64 p-4 bg-white border rounded-xl shadow-inner focus:ring-2 focus:ring-[#1d2088] outline-none resize-none transition-all"
                                    value={content}
                                    onChange={e => setContent(e.target.value)}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-white border-2 border-dashed rounded-xl flex flex-col items-center justify-center hover:bg-slate-50 transition-colors relative">
                                    <FontAwesomeIcon icon={faCloudUploadAlt} className="text-gray-300 mb-2 text-2xl" />
                                    <span className="text-[10px] font-bold text-gray-500">{imageFile ? imageFile.name : "画像を添付"}</span>
                                    <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => setImageFile(e.target.files?.[0] || null)} />
                                </div>
                                <div className="p-4 bg-white border-2 border-dashed rounded-xl flex flex-col items-center justify-center hover:bg-slate-50 transition-colors relative">
                                    <span className="text-gray-300 mb-2 text-2xl font-bold">PDF</span>
                                    <span className="text-[10px] font-bold text-gray-500">{pdfFile ? pdfFile.name : "資料を添付"}</span>
                                    <input type="file" accept="application/pdf" className="absolute inset-0 opacity-0 cursor-pointer" onChange={e => setPdfFile(e.target.files?.[0] || null)} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 右サイド：宛先管理 */}
                    <aside className="w-[400px] bg-white border-l flex flex-col shadow-inner">
                        <div className="p-6 border-b">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="font-bold text-gray-700">🎯 配信対象の指定</h3>
                                <button onClick={toggleAllDepts} className="text-[10px] font-bold text-[#1d2088] hover:underline">
                                    {selectedDepts.length === departments.length ? '全解除' : '全部署を選択'}
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-2 mb-4">
                                {departments.map(dept => (
                                    <button
                                        key={dept}
                                        onClick={() => toggleDept(dept)}
                                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${selectedDepts.includes(dept) ? 'bg-[#22ac38] text-white border-[#22ac38]' : 'bg-white text-gray-500 hover:border-gray-400'
                                            }`}
                                    >
                                        {dept} {selectedDepts.includes(dept) ? '✓' : '+'}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase mb-2 tracking-widest">個別追加</h4>
                            <div className="space-y-2">
                                {users.map(u => (
                                    <button
                                        key={u.uid}
                                        onClick={() => toggleUser(u.uid)}
                                        className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${selectedUserIds.includes(u.uid) ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white hover:bg-slate-50'
                                            }`}
                                    >
                                        <div className="text-left">
                                            <p className={`text-sm font-bold ${selectedUserIds.includes(u.uid) ? 'text-blue-700' : 'text-gray-700'}`}>{u.displayName}</p>
                                            <p className="text-[10px] text-gray-400">{u.department}</p>
                                        </div>
                                        {selectedUserIds.includes(u.uid) && <span className="text-blue-500 text-xs font-bold">追加済み</span>}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 bg-slate-50 border-t">
                            <button
                                disabled={isPublishing}
                                onClick={handlePublish}
                                className="w-full bg-[#1d2088] text-white py-4 rounded-xl font-bold flex items-center justify-center gap-3 hover:opacity-90 active:scale-95 transition-all shadow-lg disabled:bg-gray-400"
                            >
                                <FontAwesomeIcon icon={faPaperPlane} />
                                {isPublishing ? "配信中..." : "送信"}
                            </button>
                        </div>
                    </aside>
                </div>
            </main>
        </div>
    );
};

export default AdminPost;