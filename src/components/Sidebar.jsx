import React, { useState, useContext } from 'react';
import { NavLink, useNavigate, Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    BookOpen,
    Search,
    Award,
    MessageSquareCode,
    Settings,
    LogOut,
    Menu,
    X,
    BrainCircuit,
    Library,
    Users,
    ClipboardList,
    Rss,
    BarChart2,
    Calendar,
    HelpCircle,
    TrendingUp,
    Bell
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';

const Sidebar = ({ isOpen, setIsOpen }) => {
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const location = useLocation();

    const userMenuItems = [
        { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
        { name: 'Course List', icon: Search, path: '/courses' },
        { name: 'My Courses', icon: BookOpen, path: '/my-courses' },
        { name: 'Course Requests', icon: ClipboardList, path: '/course-requests' },
        { name: 'AI Assistant', icon: MessageSquareCode, path: '/ai-assistant' },
        { name: 'Settings', icon: Settings, path: '/settings' },
    ];

    const adminMenuItems = [
        { name: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
        { name: 'Course Management', icon: Library, path: '/admin#courses' },
        { name: 'Course Requests', icon: ClipboardList, path: '/admin#course-requests' },
        { name: 'User Management', icon: Users, path: '/admin#users' },
        { name: 'Analytics Dashboard', icon: TrendingUp, path: '/admin#analytics' },
        { name: 'Notifications', icon: Bell, path: '/admin#notifications' },
        { name: 'Settings', icon: Settings, path: '/admin#settings' },
    ];

    const menuItems = user?.role === 'admin' ? adminMenuItems : userMenuItems;

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const toggleSidebar = () => setIsOpen(!isOpen);
    const toggleMobileSidebar = () => setIsMobileOpen(!isMobileOpen);

    const sidebarVariants = {
        open: { width: 260, transition: { type: 'spring', stiffness: 300, damping: 30 } },
        closed: { width: 80, transition: { type: 'spring', stiffness: 300, damping: 30 } }
    };

    const NavItem = ({ item }) => {
        const Icon = item.icon;
        
        // Custom active logic to handle hash routing for the admin menu
        const isActive = location.pathname + location.hash === item.path || 
            (item.path === '/admin' && location.pathname === '/admin' && !location.hash) ||
            (item.path === '/dashboard' && location.pathname === '/dashboard') ||
            (item.path !== '/admin' && item.path !== '/dashboard' && location.pathname.startsWith(item.path));

        return (
            <Link
                to={item.path}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group relative ${isActive
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-white dark:hover:bg-slate-800'
                    }`}
                onClick={() => setIsMobileOpen(false)}
            >
                <Icon size={22} className="shrink-0" />
                <AnimatePresence>
                    {(isOpen || isMobileOpen) && (
                        <motion.span
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            className="font-bold whitespace-nowrap"
                        >
                            {item.name}
                        </motion.span>
                    )}
                </AnimatePresence>
                {!isOpen && !isMobileOpen && (
                    <div className="absolute left-full ml-4 px-3 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[70] shadow-xl whitespace-nowrap">
                        {item.name}
                    </div>
                )}
            </Link>
        );
    };

    return (
        <>
            {/* Mobile Toggle */}
            <div className="lg:hidden fixed top-4 left-4 z-[60]">
                <button
                    onClick={toggleMobileSidebar}
                    className="p-2.5 bg-slate-900 text-white rounded-xl shadow-xl border border-slate-800"
                >
                    {isMobileOpen ? <X size={24} /> : <Menu size={24} />}
                </button>
            </div>

            {/* Backdrop for mobile */}
            <AnimatePresence>
                {isMobileOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsMobileOpen(false)}
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[50] lg:hidden"
                    />
                )}
            </AnimatePresence>

            {/* Sidebar Content */}
            <motion.aside
                variants={sidebarVariants}
                animate={isMobileOpen ? "open" : (isOpen ? "open" : "closed")}
                className={`fixed left-0 top-0 h-screen bg-slate-950 text-white z-[55] flex flex-col border-r border-slate-900/50 shadow-2xl transition-all ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                    }`}
            >
                {/* Logo Section */}
                <div className="h-16 px-6 flex items-center justify-between overflow-hidden border-b border-slate-900/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-500/20 flex-shrink-0">
                            <BrainCircuit size={20} className="text-white" />
                        </div>
                        {(isOpen || isMobileOpen) && (
                            <motion.span
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="text-lg font-black tracking-tighter whitespace-nowrap bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent"
                            >
                                AI Learning Hub
                            </motion.span>
                        )}
                    </div>
                    <button
                        onClick={toggleSidebar}
                        className="hidden lg:block text-slate-500 hover:text-white transition-colors p-1"
                    >
                        <Menu size={18} />
                    </button>
                </div>

                {/* Navigation Items */}
                <div className="flex-1 px-4 py-6 space-y-2 overflow-y-auto no-scrollbar">
                    {menuItems.map((item) => (
                        <NavItem key={item.name} item={item} />
                    ))}
                </div>

                {/* User / Logout Section */}
                <div className="p-4 mt-auto border-t border-slate-900/50 space-y-2">
                    {(isOpen || isMobileOpen) && user && (
                        <div className="px-3 py-4 bg-slate-900/40 rounded-2xl flex items-center gap-3 border border-slate-900/50">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center font-black text-white shadow-lg shrink-0">
                                {user.name?.[0]?.toUpperCase() || 'U'}
                            </div>
                            <div className="overflow-hidden">
                                <p className="text-sm font-black truncate text-slate-100">{user.name}</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest truncate">{user.role}</p>
                            </div>
                        </div>
                    )}

                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-4 px-4 py-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-all duration-200 group relative"
                    >
                        <LogOut size={22} className="shrink-0" />
                        {(isOpen || isMobileOpen) && <span className="font-black text-sm uppercase tracking-wider">Logout</span>}
                        {!isOpen && !isMobileOpen && (
                            <div className="absolute left-full ml-4 px-3 py-1.5 bg-red-950 text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-[70] shadow-xl whitespace-nowrap">
                                Logout
                            </div>
                        )}
                    </button>
                </div>
            </motion.aside>
        </>
    );
};

export default Sidebar;
