import { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface UserTarget {
    uid: string;
    displayName: string;
    department: string;
    email: string;
}

export const useAdminData = () => {
    const [departments, setDepartments] = useState<string[]>([]);
    const [users, setUsers] = useState<UserTarget[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            const querySnapshot = await getDocs(collection(db, "users"));
            const userList: UserTarget[] = [];
            const deptSet = new Set<string>();

            querySnapshot.forEach((doc) => {
                const data = doc.data();
                const user: UserTarget = {
                    uid: doc.id,
                    displayName: data.displayName || '名称未設定',
                    department: data.department || '部署未設定',
                    email: data.email || ''
                };
                userList.push(user);
                if (data.department) deptSet.add(data.department);
            });

            setUsers(userList);
            setDepartments(Array.from(deptSet).sort());
            setLoading(false);
        };
        fetchData();
    }, []);

    return { departments, users, loading };
};