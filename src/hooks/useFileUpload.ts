import { useState } from 'react';

export const useFileUpload = () => {
    const [isUploading, setIsUploading] = useState(false);

    const uploadFile = async (file: File): Promise<string | null> => {
        setIsUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            // エックスサーバーに配置したPHPを呼び出す
            const response = await fetch('https://internal-portal.csyam.com/upload.php', {
                method: 'POST',
                body: formData,
            });

            const result = await response.json();
            if (result.status === 'success') {
                return result.url; // 保存されたファイルのURLを返す
            } else {
                alert(result.message);
                return null;
            }
        } catch (error) {
            console.error('通信エラー:', error);
            return null;
        } finally {
            setIsUploading(false);
        }
    };

    return { uploadFile, isUploading };
};