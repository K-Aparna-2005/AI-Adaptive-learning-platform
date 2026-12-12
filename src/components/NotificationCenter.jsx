import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Bell, BellRing, X, ExternalLink, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../context/ThemeContext';

const NotificationCenter = () => {
    const [notifications, setNotifications] = useState([]);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const dropdownRef = useRef(null);
    const { isDarkMode } = useTheme();
    const navigate = useNavigate();

    useEffect(() => {
        fetchNotifications();
        
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const fetchNotifications = async () => {
        try {
            const userStr = localStorage.getItem('olms_user');
            if (!userStr) return;
            const token = JSON.parse(userStr).token;
            const res = await axios.get('http://localhost:5000/api/notifications', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(res.data);
        } catch (error) {
            console.error("Failed to fetch notifications", error);
        } finally {
            setLoading(false);
        }
    };

    const markAsRead = async (id) => {
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            await axios.put(`http://localhost:5000/api/notifications/${id}/read`, {}, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
        } catch (error) {
            console.error("Failed to mark as read", error);
        }
    };

    const clearAll = async () => {
        if (!window.confirm("Clear all notifications?")) return;
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            await axios.delete('http://localhost:5000/api/notifications', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setNotifications([]);
        } catch (error) {
            console.error("Failed to clear notifications", error);
        }
    };

    const handleNotificationClick = (notification) => {
        if (!notification.isRead) markAsRead(notification._id);
        if (notification.link) {
            navigate(notification.link);
            setIsOpen(false);
        }
    };

    const unreadCount = notifications.filter(n => !n.isRead).length;

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-2.5 rounded-xl transition-all relative ${
                    isDarkMode 
                        ? 'bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700 hover:border-zinc-500' 
                        : 'bg-white text-slate-500 hover:text-blue-600 border border-slate-100 hover:border-blue-100 shadow-sm'
                }`}
            >
                {unreadCount > 0 ? (
                    <BellRing size={20} className={unreadCount > 0 ? "animate-swing" : ""} />
                ) : (
                    <Bell size={20} />
                )}
                
                {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 h-5 w-5 bg-red-600 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white dark:border-zinc-900 shadow-lg">
                        {unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className={`absolute right-0 mt-3 w-80 md:w-96 rounded-[1.5rem] shadow-2xl border overflow-hidden z-[100] transition-all animate-in fade-in slide-in-from-top-2 duration-200 ${
                    isDarkMode ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-slate-100'
                }`}>
                    <div className={`px-6 py-4 flex items-center justify-between border-b ${isDarkMode ? 'border-zinc-800 bg-zinc-800/50' : 'border-slate-50 bg-slate-50/50'}`}>
                        <h3 className="font-black text-sm uppercase tracking-widest opacity-70">Notifications</h3>
                        <div className="flex gap-2">
                            {notifications.length > 0 && (
                                <button onClick={clearAll} className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors" title="Clear all">
                                    <Trash2 size={16} />
                                </button>
                            )}
                            <button onClick={() => setIsOpen(false)} className="p-1.5 rounded-lg opacity-40 hover:opacity-100 transition-opacity">
                                <X size={16} />
                            </button>
                        </div>
                    </div>

                    <div className="max-h-[400px] overflow-y-auto no-scrollbar">
                        {loading ? (
                            <div className="py-12 flex justify-center">
                                <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="py-20 text-center flex flex-col items-center gap-3">
                                <div className={`p-4 rounded-full ${isDarkMode ? 'bg-zinc-800' : 'bg-slate-50'}`}>
                                    <Bell size={32} className="opacity-20" />
                                </div>
                                <p className="text-sm font-bold opacity-40">All caught up!</p>
                            </div>
                        ) : (
                            <div className="divide-y dark:divide-zinc-800 divide-slate-50">
                                {notifications.map((notification) => (
                                    <div
                                        key={notification._id}
                                        onClick={() => handleNotificationClick(notification)}
                                        className={`px-6 py-4 cursor-pointer transition-all hover:bg-blue-500/5 group relative ${
                                            !notification.isRead ? (isDarkMode ? 'bg-blue-500/10' : 'bg-blue-50/50') : ''
                                        }`}
                                    >
                                        {!notification.isRead && (
                                            <div className="absolute left-2 top-1/2 -translate-y-1/2 w-1 h-8 bg-blue-600 rounded-full"></div>
                                        )}
                                        <div className="flex justify-between gap-4">
                                            <p className={`text-sm font-bold leading-tight ${
                                                !notification.isRead ? (isDarkMode ? 'text-white' : 'text-slate-900') : 'opacity-60'
                                            }`}>
                                                {notification.message}
                                            </p>
                                        </div>
                                        <div className="mt-2 flex items-center justify-between">
                                            <span className="text-[10px] font-black uppercase tracking-widest opacity-40">
                                                {new Date(notification.createdAt).toLocaleDateString()}
                                            </span>
                                            {notification.link && (
                                                <span className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-[10px] font-black uppercase tracking-widest">
                                                    View <ExternalLink size={10} />
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className={`px-6 py-3 text-center border-t ${isDarkMode ? 'border-zinc-800' : 'border-slate-50'}`}>
                        <button onClick={() => navigate('/notifications')} className="text-[10px] font-black uppercase tracking-widest text-blue-500 hover:underline">
                            View All Activity
                        </button>
                    </div>
                </div>
            )}

            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes swing {
                    0% { transform: rotate(0deg); }
                    10% { transform: rotate(10deg); }
                    30% { transform: rotate(-10deg); }
                    50% { transform: rotate(5deg); }
                    70% { transform: rotate(-5deg); }
                    100% { transform: rotate(0deg); }
                }
                .animate-swing {
                    transform-origin: top center;
                    animation: swing 2s infinite;
                }
                .no-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .no-scrollbar {
                    -ms-overflow-style: none;
                    scrollbar-width: none;
                }
            `}} />
        </div>
    );
};

export default NotificationCenter;
