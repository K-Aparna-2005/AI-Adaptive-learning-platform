import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import {
    LayoutDashboard,
    Search,
    Bell,
    ArrowUpRight,
    Star,
    Flame,
    Trophy,
    TrendingUp,
    Zap,
    BookOpen,
    RefreshCw,
    X,
    CheckCircle2,
    Calendar,
    Clock,
    PlayCircle,
    ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const Dashboard = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [courses, setCourses] = useState([]);
    const [enrolledCourses, setEnrolledCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const { isDarkMode } = useTheme();
    const [stats, setStats] = useState({
        streak: 0,
        knowledgeScore: 0,
        learningHours: 0,
        history: [],
        skills: [],
        progressMap: {},
        confidenceInsights: { overconfidentCount: 0, underconfidentCount: 0, alignedCount: 0, totalWithConfidence: 0 }
    });

    // Demand states removed

    // Interactivity States
    const [searchTerm, setSearchTerm] = useState('');
    const [refreshingDiagnostics, setRefreshingDiagnostics] = useState(false);
    const [hoveredDay, setHoveredDay] = useState(null);
    const [greeting, setGreeting] = useState('');

    // Mock Data for New Widgets
    const recentActivity = (stats.recentSubmissions || []).map((sub, index) => {
        // Map backend submissions to timeline format
        return {
            id: sub._id || index,
            type: 'quiz',
            title: sub.courseId?.title || 'Course Quiz',
            action: sub.passed ? `Scored ${sub.score}%` : 'Attempted Quiz',
            time: new Date(sub.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
            icon: sub.passed ? CheckCircle2 : PlayCircle,
            color: sub.passed ? 'text-emerald-500' : 'text-blue-500',
            bg: sub.passed ? 'bg-emerald-500/10' : 'bg-blue-500/10'
        };
    });

    const [appRecommendedCourses, setAppRecommendedCourses] = useState([]);



    useEffect(() => {
        const hour = new Date().getHours();
        if (hour < 12) setGreeting('Good morning');
        else if (hour < 18) setGreeting('Good afternoon');
        else if (hour < 22) setGreeting('Good evening');
        else setGreeting('Good night');

        const fetchData = async () => {
            try {
                const storedUser = localStorage.getItem('olms_user');
                const token = storedUser ? JSON.parse(storedUser).token : '';
                const config = { headers: { Authorization: `Bearer ${token}` } };

                const [coursesRes, statsRes, recommendationsRes] = await Promise.all([
                    axios.get('http://localhost:5000/api/courses', config),
                    axios.get('http://localhost:5000/api/stats', config),
                    axios.get('http://localhost:5000/api/recommendations', config)
                ]);

                setCourses(coursesRes.data);
                setStats(statsRes.data);
                setAppRecommendedCourses(recommendationsRes.data);

                if (user && user.enrolledCourses) {
                    const enrolled = coursesRes.data.filter(c =>
                        user.enrolledCourses.some(id => {
                            const courseIdStr = c._id ? c._id.toString() : '';
                            const userIdStr = id ? (typeof id === 'string' ? id : id._id ? id._id.toString() : id.toString()) : '';
                            return courseIdStr === userIdStr;
                        })
                    );
                    setEnrolledCourses(enrolled);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        if (user) fetchData();
    }, [user]);

    const handleRefresh = () => {
        setRefreshingDiagnostics(true);
        setTimeout(() => setRefreshingDiagnostics(false), 1500);
    };



    // Event handlers removed for Demand logic

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-transparent backdrop-blur-sm">
            <div className="flex flex-col items-center gap-4">
                <div className="w-8 h-8 border-2 border-zinc-200 border-t-blue-500 rounded-full animate-spin" />
                <p className={`font-mono text-xs tracking-widest uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Loading System</p>
            </div>
        </div>
    );

    const filteredCourses = enrolledCourses.filter(course => Object.values(course).join(' ').toLowerCase().includes(searchTerm.toLowerCase()));

    // Removed fallback arrays, we now use the real `stats` data which has safe defaults from the backend.
    const activityHistory = stats.history || [];
    const skillsData = stats.skills || [];

    // Map backend color names to Tailwind CSS classes
    const getColorClass = (colorStr) => {
        if (!colorStr) return 'bg-blue-500';
        if (colorStr.includes('indigo')) return 'bg-indigo-500';
        if (colorStr.includes('emerald')) return 'bg-emerald-500';
        if (colorStr.includes('orange')) return 'bg-orange-500';
        return 'bg-blue-500'; // default
    };

    // Calendar Calculations
    const currentDate = new Date();
    const currentMonthStr = currentDate.toLocaleString('default', { month: 'short' }).toUpperCase();
    const currentYearStr = currentDate.getFullYear().toString().slice(-2);
    const currentDay = currentDate.getDate();
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
    const daysArray = Array(firstDayOfMonth).fill(null).concat([...Array(daysInMonth)].map((_, i) => i + 1));

    // Circular Progress Helper
    const CircularProgress = ({ percentage, size, strokeWidth, colorClass }) => {
        const radius = (size - strokeWidth) / 2;
        const circumference = radius * 2 * Math.PI;
        const offset = circumference - (percentage / 100) * circumference;
        return (
            <svg width={size} height={size} className="transform -rotate-90">
                <circle cx={size / 2} cy={size / 2} r={radius} stroke="currentColor" strokeWidth={strokeWidth} fill="transparent" className={isDarkMode ? 'text-zinc-800' : 'text-slate-200'} />
                <motion.circle
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: offset }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    cx={size / 2} cy={size / 2} r={radius} stroke="currentColor" strokeWidth={strokeWidth} fill="transparent" strokeDasharray={circumference} className={`${colorClass} stroke-current`} strokeLinecap="round"
                />
            </svg>
        );
    };

    return (
        <div className={`max-w-[1500px] mx-auto p-4 md:p-6 lg:p-8 min-h-screen font-sans relative z-10`}>

            {/* HEADER */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 relative z-50 glass-panel !rounded-full px-6 py-3">
                <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/20`}>
                        <LayoutDashboard size={18} strokeWidth={2.5} />
                    </div>
                    <h1 className="text-lg font-bold tracking-tight">Focus Layer</h1>
                </div>

                <div className="flex items-center gap-4 md:gap-6">
                    <div className="relative group md:w-64 lg:w-80">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors" size={16} />
                        <input
                            type="text"
                            placeholder="Search workspace..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`rounded-full pl-10 pr-4 py-2 w-full transition-all outline-none text-sm font-medium border ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700/50 focus:bg-zinc-800 text-white placeholder-zinc-500' : 'bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-blue-100/50 text-slate-800 placeholder-slate-400'}`}
                        />
                    </div>



                        <div className={`flex items-center gap-3 pl-3 md:pl-5 border-l ${isDarkMode ? 'border-zinc-700' : 'border-slate-200'}`}>
                            <div className="text-right hidden sm:block">
                                <p className="text-sm font-bold leading-tight">{user.name}</p>
                                <p className="text-[10px] font-black uppercase tracking-widest text-blue-500">Pro Learner</p>
                            </div>
                            <div className={`w-9 h-9 rounded-full overflow-hidden shadow-md ring-2 ring-offset-2 ${isDarkMode ? 'ring-zinc-700 ring-offset-[#09090b]' : 'ring-slate-200 ring-offset-[#f8fafc]'}`}>
                                <img src={`https://ui-avatars.com/api/?name=${user.name}&background=3b82f6&color=fff&bold=true`} alt="User" />
                            </div>
                        </div>
                    </div>
            </header>

            {/* MAIN 12-COLUMN GRID LAYOUT */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">

                {/* LEFT: MAIN CONTENT AREA (8 Cols) */}
                <div className="lg:col-span-8 space-y-6 lg:space-y-8">

                    {/* TOP ROW: GREETING & MINI STATS */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

                        {/* Greeting Tile (span 2) */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
                            className="md:col-span-2 glass-panel p-8 relative overflow-hidden group flex flex-col justify-between min-h-[220px]"
                        >
                            {/* Animated Background Mesh Inside Card */}
                            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-transparent to-indigo-500/5 opacity-50 pointer-events-none" />
                            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-[80px] -translate-y-1/2 translate-x-1/2" />

                            <div className="relative z-10">
                                <p className="text-[10px] font-black tracking-[0.2em] uppercase opacity-50 mb-3 flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Neural Sync Active
                                </p>
                                <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-2 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-300 bg-clip-text text-transparent">
                                    {greeting}, {user.name.split(' ')[0]}.
                                </h2>
                                <p className="text-sm font-medium opacity-70 max-w-sm leading-relaxed mb-8">
                                    You have conquered <strong className="font-black text-blue-500 dark:text-blue-400">{stats.knowledgeScore}%</strong> of your master path. Keep the momentum going!
                                </p>
                            </div>
                            <div className="relative z-10 flex gap-4">
                                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                                    <Link to="/my-courses" className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30 text-xs font-black uppercase tracking-wider">
                                        <PlayCircle size={16} /> Resume Journey
                                    </Link>
                                </motion.div>
                            </div>
                        </motion.div>

                        {/* Streak Tile (span 1) */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }}
                            className="glass-panel p-6 glass-panel-hover flex flex-col justify-between min-h-[220px]"
                        >
                            <div className="flex justify-between items-start">
                                <div className="p-3 rounded-2xl bg-orange-500/10 text-orange-500 ring-1 ring-orange-500/20 shadow-[0_0_15px_rgba(249,115,22,0.1)]">
                                    <Flame size={20} className="fill-orange-500/20" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest opacity-40">Current</span>
                            </div>
                            <div className="mt-auto">
                                <div className="flex items-baseline gap-2 mb-1">
                                    <span className="text-5xl font-black tracking-tighter">{stats.streak}</span>
                                    <span className="text-sm font-bold opacity-50">Days</span>
                                </div>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-orange-500 dark:text-orange-400">On Fire!</p>
                            </div>
                        </motion.div>
                    </div>

                    {/* MIDDLE SECTION: ACTIVE PATHS & ACTIVITY */}
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

                        {/* Active Paths with Progress Rings */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                            className="xl:col-span-1 glass-panel p-6 flex flex-col h-[400px]"
                        >
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-black tracking-tight">Active Paths</h3>
                                <Link to="/courses" className="text-[10px] font-black uppercase tracking-widest text-blue-500 hover:text-blue-600 bg-blue-500/10 px-3 py-1.5 rounded-lg transition-colors">View All</Link>
                            </div>

                            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                                <AnimatePresence>
                                    {filteredCourses.length > 0 ? filteredCourses.map((course, idx) => {
                                        const progress = stats.progressMap[course._id] || 0;
                                        return (
                                            <motion.div
                                                key={idx} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                                                onClick={() => navigate(`/course/${course._id}`)}
                                                className={`flex items-center gap-4 p-3 rounded-2xl cursor-pointer transition-all border ${isDarkMode ? 'bg-zinc-800/20 border-white/5 hover:bg-zinc-800/40 hover:border-white/10' : 'bg-slate-50/50 border-slate-100 hover:bg-white hover:border-slate-200 hover:shadow-sm'}`}
                                            >
                                                <div className="relative shrink-0">
                                                    <CircularProgress percentage={progress} size={48} strokeWidth={4} colorClass="text-blue-500" />
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <div className="w-8 h-8 rounded-full overflow-hidden">
                                                            <img src={course.imageUrl} className="w-full h-full object-cover" alt="" />
                                                        </div>
                                                    </div>
                                                </div>
                                                <div className="flex-grow min-w-0 py-1">
                                                    <h4 className="text-sm font-bold truncate mb-0.5">{course.title}</h4>
                                                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">{progress}% Complete</p>
                                                </div>
                                                <ArrowUpRight size={16} className="opacity-30 group-hover:opacity-100 transition-opacity" />
                                            </motion.div>
                                        )
                                    }) : (
                                        <div className="h-full flex flex-col items-center justify-center opacity-50">
                                            <BookOpen className="mb-2" size={24} />
                                            <p className="text-xs font-bold">No active paths matching criteria.</p>
                                        </div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </motion.div>

                        {/* Interactive Sparkline */}
                        <motion.div
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                            className="xl:col-span-1 glass-panel p-6 flex flex-col justify-between h-[400px]"
                        >
                            <div>
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 bg-blue-500/10 rounded-lg text-blue-500"><TrendingUp size={16} /></div>
                                        <h3 className="text-lg font-black tracking-tight">Focus Metric</h3>
                                    </div>
                                </div>
                                <p className="text-xs font-semibold opacity-60">Learning hours logged per day</p>
                            </div>

                            <div className="flex-grow flex items-end gap-2 h-40 pt-10">
                                {activityHistory.map((h, i) => (
                                    <div key={i} className="flex-1 flex flex-col items-center gap-3 group relative cursor-pointer" onMouseEnter={() => setHoveredDay(i)} onMouseLeave={() => setHoveredDay(null)}>
                                        <AnimatePresence>
                                            {hoveredDay === i && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: -5 }} exit={{ opacity: 0, y: 0 }}
                                                    className={`absolute -top-10 px-3 py-1.5 rounded-xl text-[10px] font-black tracking-widest whitespace-nowrap z-20 shadow-lg ${isDarkMode ? 'bg-white text-black' : 'bg-slate-900 text-white'}`}
                                                >
                                                    {h.value || 0} HRS
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                        <motion.div
                                            initial={{ height: 0 }} animate={{ height: `${Math.max(8, h.value || 0)}%` }}
                                            className={`w-full max-w-[32px] rounded-xl transition-all relative overflow-hidden ${i === activityHistory.length - 1 ? 'bg-gradient-to-t from-blue-600 to-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : isDarkMode ? 'bg-zinc-800 group-hover:bg-zinc-700' : 'bg-slate-200 group-hover:bg-slate-300'}`}
                                        >
                                            {i === activityHistory.length - 1 && <div className="absolute inset-0 bg-white/20 w-full h-full transform -skew-x-12 translate-x-full animate-[shimmer_2s_infinite]" />}
                                        </motion.div>
                                        <span className={`text-[10px] font-black uppercase ${i === activityHistory.length - 1 ? 'text-blue-500' : 'opacity-40'}`}>{h.day}</span>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </div>

                    {/* TRENDING COURSES REMOVED */}

                    {/* RECOMMENDED COURSES */}
                    <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
                    >
                        <div className="flex items-center justify-between mb-4 px-2 mt-8">
                            <h3 className="text-xl font-black tracking-tight flex items-center gap-2">
                                <Star className="text-amber-500 fill-amber-500" size={20} /> Recommended For You
                            </h3>
                        </div>

                        {appRecommendedCourses.length === 0 ? (
                            <div className="bg-slate-100 dark:bg-zinc-800/50 p-6 rounded-2xl border border-slate-200 dark:border-zinc-700 text-center">
                                <p className="text-sm font-bold text-slate-500">No suggestions right now. Keep learning to get personalized recommendations!</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                {appRecommendedCourses.map((course, i) => (
                                    <motion.div whileHover={{ y: -5, scale: 1.02 }} key={i} onClick={() => navigate(`/course/${course._id}`)} className="glass-panel overflow-hidden group cursor-pointer border border-transparent hover:border-emerald-500/30 flex flex-col h-full bg-white dark:bg-zinc-900/40">
                                        
                                        <div className="h-40 w-full overflow-hidden relative">
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent z-10" />
                                            <img src={course.imageUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&fit=crop'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="" />
                                            
                                            {/* Top badges */}
                                            <div className="absolute top-3 left-4 z-20 flex gap-2">
                                                <span className={`text-[10px] font-black tracking-widest uppercase px-2 py-1 rounded-md shadow-lg
                                                    ${course.difficultyLevel === 'Beginner' ? 'bg-emerald-500 text-white' : 
                                                      course.difficultyLevel === 'Intermediate' ? 'bg-amber-500 text-white' : 
                                                      'bg-rose-500 text-white'}`}>
                                                    {course.difficultyLevel || 'Beginner'}
                                                </span>
                                            </div>
                                            
                                            {/* Bottom Badges */}
                                            <span className="absolute bottom-3 left-4 z-20 text-[10px] font-black tracking-widest text-white uppercase bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/10">{course.category || 'General'}</span>
                                        </div>

                                        <div className="p-5 flex flex-col flex-grow relative">
                                            <div className="absolute -top-4 right-4 w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transform translate-y-2 group-hover:translate-y-0 shadow-lg shadow-emerald-500/30 transition-all z-30">
                                                <ArrowUpRight size={16} />
                                            </div>
                                            
                                            <h4 className="font-bold text-base mb-2 group-hover:text-emerald-500 transition-colors line-clamp-1">{course.title}</h4>
                                            
                                            <div className="flex flex-wrap gap-1 mb-3">
                                                {(course.tags || []).slice(0, 3).map((tag, idx) => (
                                                    <span key={idx} className="text-[9px] uppercase font-bold text-slate-500 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 rounded">#{tag}</span>
                                                ))}
                                            </div>

                                            <div className="mt-auto bg-emerald-50/50 dark:bg-emerald-900/10 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/30 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-900/20 transition-colors">
                                                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-start gap-2">
                                                    <Zap size={14} className="mt-0.5 shrink-0" />
                                                    <span className="leading-tight">{course.reason}</span>
                                                </p>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </motion.div>
                </div>

                {/* RIGHT SIDEBAR: WIDGETS (4 Cols) */}
                <div className="lg:col-span-4 space-y-6 lg:space-y-8">

                    {/* Focus Shield Stats Widget */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 }}
                        className="glass-panel p-6 overflow-hidden relative group"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/4"></div>
                        <div className="flex items-center justify-between mb-4 relative z-10">
                            <h3 className="font-black tracking-tight flex items-center gap-2"><ShieldAlert size={16} className="text-indigo-500" /> Focus Shield</h3>
                            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 bg-indigo-500/10 px-2 py-1 rounded-md">Real-time</span>
                        </div>
                        <div className="flex items-end gap-3 relative z-10">
                            <span className="text-5xl font-black tracking-tighter text-indigo-600 dark:text-indigo-400">{stats.focusScore !== undefined ? stats.focusScore : 100}</span>
                            <span className="text-sm font-bold opacity-50 mb-1">/ 100</span>
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 mt-2 relative z-10">Attention Span Score</p>
                        
                        {/* Interactive Warning Bar */}
                        <div className="mt-4 h-2 w-full bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden relative z-10">
                            <motion.div 
                                initial={{ width: 0 }} 
                                animate={{ width: `${stats.focusScore !== undefined ? stats.focusScore : 100}%` }} 
                                transition={{ duration: 1 }}
                                className={`h-full rounded-full ${stats.focusScore < 50 ? 'bg-red-500' : stats.focusScore < 80 ? 'bg-orange-500' : 'bg-indigo-500'}`}
                            />
                        </div>
                    </motion.div>

                    {/* Confidence Insights Widget */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
                        className="glass-panel p-6 overflow-hidden relative group"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2"></div>
                        <div className="flex items-center justify-between mb-6 relative z-10">
                            <h3 className="font-black tracking-tight flex items-center gap-2"><Trophy size={16} className="text-purple-500" /> Cognitive Alignment</h3>
                            <span className="text-[10px] font-black uppercase tracking-widest text-purple-500 bg-purple-500/10 px-2 py-1 rounded-md">AI Insights</span>
                        </div>

                        {(!stats.confidenceInsights || stats.confidenceInsights.totalWithConfidence === 0) ? (
                            <div className="text-center py-4 relative z-10">
                                <p className="text-xs font-bold opacity-50 mb-2">Not enough data.</p>
                                <p className="text-[10px] font-bold uppercase tracking-widest text-purple-500">Take more quizzes!</p>
                            </div>
                        ) : (
                            <div className="space-y-4 relative z-10">
                                <div>
                                    <div className="flex justify-between items-end mb-1.5">
                                        <span className="text-xs font-bold text-green-600 dark:text-green-400">Perfectly Aligned</span>
                                        <span className="text-[10px] font-mono font-bold opacity-60">{stats.confidenceInsights.alignedCount}</span>
                                    </div>
                                    <div className="h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                        <motion.div initial={{ width: 0 }} animate={{ width: `${(stats.confidenceInsights.alignedCount / stats.confidenceInsights.totalWithConfidence) * 100}%` }} className="h-full rounded-full bg-green-500" />
                                    </div>
                                </div>
                                <div>
                                    <div className="flex justify-between items-end mb-1.5">
                                        <span className="text-xs font-bold text-red-500">Overconfident</span>
                                        <span className="text-[10px] font-mono font-bold opacity-60">{stats.confidenceInsights.overconfidentCount}</span>
                                    </div>
                                    <div className="h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                        <motion.div initial={{ width: 0 }} animate={{ width: `${(stats.confidenceInsights.overconfidentCount / stats.confidenceInsights.totalWithConfidence) * 100}%` }} className="h-full rounded-full bg-red-500" />
                                    </div>
                                    <p className="text-[9px] mt-1 font-bold tracking-widest uppercase opacity-40">High Confidence, Low Score</p>
                                </div>
                                <div>
                                    <div className="flex justify-between items-end mb-1.5">
                                        <span className="text-xs font-bold text-orange-500">Underconfident</span>
                                        <span className="text-[10px] font-mono font-bold opacity-60">{stats.confidenceInsights.underconfidentCount}</span>
                                    </div>
                                    <div className="h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                        <motion.div initial={{ width: 0 }} animate={{ width: `${(stats.confidenceInsights.underconfidentCount / stats.confidenceInsights.totalWithConfidence) * 100}%` }} className="h-full rounded-full bg-orange-500" />
                                    </div>
                                </div>
                            </div>
                        )}
                    </motion.div>

                    {/* Mini Calendar Widget */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}
                        className="glass-panel p-6"
                    >
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="font-black tracking-tight flex items-center gap-2"><Calendar size={16} className="text-blue-500" /> Calendar</h3>
                            <span className="text-[10px] font-black uppercase tracking-widest text-blue-500 bg-blue-500/10 px-2 py-1 rounded-md">{`${currentMonthStr} '${currentYearStr}`}</span>
                        </div>
                        <div className="grid grid-cols-7 gap-y-3 text-center mb-2">
                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="text-[10px] font-black opacity-40">{d}</div>)}
                            {daysArray.map((day, i) => {
                                if (day === null) {
                                    return <div key={`empty-${i}`} className="py-1.5" />;
                                }
                                const isToday = day === currentDay; // Actual today
                                const hasEvent = [12, 18, 24].includes(day); // Mock events
                                return (
                                    <div key={i} className="relative py-1.5 group cursor-pointer">
                                        <span className={`text-xs font-bold w-7 h-7 mx-auto flex items-center justify-center rounded-full transition-colors ${isToday ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/40' : 'hover:bg-slate-100 dark:hover:bg-zinc-800'}`}>
                                            {day}
                                        </span>
                                        {hasEvent && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 bg-orange-500 rounded-full"></div>}
                                    </div>
                                )
                            })}
                        </div>
                    </motion.div>

                    {/* Proficiency Skills Widget */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}
                        className="glass-panel p-6"
                    >
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="font-black tracking-tight flex items-center gap-2"><Trophy size={16} className="text-yellow-500" /> Aptitude</h3>
                            <span className="text-xs font-mono font-bold bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded-lg">#142</span>
                        </div>
                        <div className="space-y-5">
                            {skillsData.map((skill, i) => (
                                <div key={i}>
                                    <div className="flex justify-between items-end mb-2">
                                        <span className="text-xs font-bold">{skill.name}</span>
                                        <span className="text-[10px] font-mono font-bold opacity-60">{skill.val}%</span>
                                    </div>
                                    <div className={`h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-zinc-800' : 'bg-slate-100'}`}>
                                        <motion.div
                                            initial={{ width: 0 }} animate={{ width: `${skill.val}%` }} transition={{ duration: 1.5, delay: 0.5 }}
                                            className={`h-full rounded-full ${getColorClass(skill.color)} shadow-[0_0_10px_currentColor] opacity-80`}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>

                    {/* Course Completion Analysis Widget */}
                    <motion.div
                        initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5 }}
                        className="glass-panel p-6 flex-1 relative overflow-hidden group"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/4"></div>
                        <h3 className="font-black tracking-tight flex items-center gap-2 mb-6 relative z-10"><BookOpen size={16} className="text-emerald-500" /> Analytics</h3>

                        {(() => {
                            const total = enrolledCourses.length;
                            const completed = enrolledCourses.filter(c => stats.progressMap[c._id] === 100).length;
                            const inProgress = enrolledCourses.filter(c => stats.progressMap[c._id] > 0 && stats.progressMap[c._id] < 100).length;
                            const notStarted = total - completed - inProgress;
                            const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

                            return (
                                <div className="space-y-6 relative z-10">
                                    <div className="flex items-end gap-3">
                                        <span className="text-5xl font-black tracking-tighter text-emerald-600 dark:text-emerald-400">{rate}%</span>
                                        <span className="text-[10px] font-bold opacity-50 mb-1 uppercase tracking-widest leading-tight">Overall<br/>Completion</span>
                                    </div>
                                    
                                    <div className="space-y-4 pt-2">
                                        {/* Completed */}
                                        <div>
                                            <div className="flex justify-between items-end mb-1.5">
                                                <span className="text-xs font-bold text-emerald-500">Graduated</span>
                                                <span className="text-[10px] font-mono font-bold opacity-60">{completed} / {total}</span>
                                            </div>
                                            <div className="h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                                <motion.div initial={{ width: 0 }} animate={{ width: `${total > 0 ? (completed/total)*100 : 0}%` }} className="h-full rounded-full bg-emerald-500 shadow-[0_0_10px_currentColor] opacity-80" />
                                            </div>
                                        </div>
                                        
                                        {/* In Progress */}
                                        <div>
                                            <div className="flex justify-between items-end mb-1.5">
                                                <span className="text-xs font-bold text-blue-500">In Progress</span>
                                                <span className="text-[10px] font-mono font-bold opacity-60">{inProgress} / {total}</span>
                                            </div>
                                            <div className="h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                                <motion.div initial={{ width: 0 }} animate={{ width: `${total > 0 ? (inProgress/total)*100 : 0}%` }} className="h-full rounded-full bg-blue-500" />
                                            </div>
                                        </div>

                                        {/* Not Started */}
                                        <div>
                                            <div className="flex justify-between items-end mb-1.5">
                                                <span className="text-xs font-bold text-zinc-500">Not Started</span>
                                                <span className="text-[10px] font-mono font-bold opacity-60">{notStarted} / {total}</span>
                                            </div>
                                            <div className="h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                                                <motion.div initial={{ width: 0 }} animate={{ width: `${total > 0 ? (notStarted/total)*100 : 0}%` }} className="h-full rounded-full bg-zinc-500" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}
                    </motion.div>
                </div>
            </div>

            {/* REQUEST COURSE MODAL REMOVED */}
        </div>
    );
};

export default Dashboard;
