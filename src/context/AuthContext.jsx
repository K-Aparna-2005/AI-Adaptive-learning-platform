import React, { createContext, useState, useEffect } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('olms_user');
        if (storedUser) {
            const authData = JSON.parse(storedUser);
            setUser(authData);

            // Fetch fresh profile to sync enrollments
            const fetchProfile = async () => {
                try {
                    const config = { headers: { Authorization: `Bearer ${authData.token}` } };
                    const res = await axios.get('http://localhost:5000/api/auth/profile', config);
                    const freshData = { ...authData, ...res.data };
                    setUser(freshData);
                    localStorage.setItem('olms_user', JSON.stringify(freshData));
                } catch (err) {
                    console.error('Session expired or server down');
                    if (err.response && err.response.status === 401) logout();
                } finally {
                    setLoading(false);
                }
            };
            fetchProfile();
        } else {
            setLoading(false);
        }
    }, []);

    const login = async (email, password) => {
        const response = await axios.post('http://localhost:5000/api/auth/login', { email, password });
        const authData = response.data;
        setUser(authData);
        localStorage.setItem('olms_user', JSON.stringify(authData));
        return authData;
    };

    const register = async (name, email, password) => {
        const response = await axios.post('http://localhost:5000/api/auth/register', { name, email, password });
        const authData = response.data;
        setUser(authData);
        localStorage.setItem('olms_user', JSON.stringify(authData));
        return authData;
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('olms_user');
    };

    const updateContextUser = (newData) => {
        const updatedUser = { ...user, ...newData };
        setUser(updatedUser);
        localStorage.setItem('olms_user', JSON.stringify(updatedUser));
    };

    return (
        <AuthContext.Provider value={{ user, loading, login, register, logout, updateContextUser }}>
            {children}
        </AuthContext.Provider>
    );
};
