import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { BookOpen, PlayCircle, Award, CheckCircle2, Search, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const MyCourses = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [enrolledCourses, setEnrolledCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [filter, setFilter] = useState('all'); // all, in-progress, completed
    const { isDarkMode } = useTheme();
    const [stats, setStats] = useState({ progressMap: {} });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const storedUser = localStorage.getItem('olms_user');
                const token = storedUser ? JSON.parse(storedUser).token : '';
                const config = { headers: { Authorization: `Bearer ${token}` } };

                const [coursesRes, statsRes] = await Promise.all([
                    axios.get('http://localhost:5000/api/courses', config),
                    axios.get('http://localhost:5000/api/stats', config)
                ]);

                setStats(statsRes.data);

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

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-transparent backdrop-blur-sm">
            <div className="flex flex-col items-center gap-4">
                <div className="w-8 h-8 border-2 border-zinc-200 border-t-blue-500 rounded-full animate-spin" />
                <p className={`font-mono text-xs tracking-widest uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Loading Courses</p>
            </div>
        </div>
    );

    const filteredCourses = enrolledCourses.filter(course => {
        const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase());
        const progress = stats.progressMap[course._id] || 0;

        if (filter === 'completed') return matchesSearch && progress === 100;
        if (filter === 'in-progress') return matchesSearch && progress < 100;
        return matchesSearch;
    });

    return (
        <div className={`max-w-[1440px] mx-auto p-4 md:p-6 lg:p-8 min-h-screen font-sans relative z-10`}>

            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <div>
                    <h1 className="text-3xl font-black tracking-tight mb-2">My Courses</h1>
                    <p className={`text-sm font-medium ${isDarkMode ? 'text-zinc-400' : 'text-slate-500'}`}>
                        Manage and resume your enrolled learning paths.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative group w-full sm:w-64">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input
                            type="text"
                            placeholder="Find a course..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`rounded-full pl-10 pr-4 py-2.5 w-full transition-all outline-none text-sm font-medium border ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700/50 focus:bg-zinc-800 text-white placeholder-zinc-500' : 'bg-white border-slate-200 focus:ring-4 focus:ring-blue-100/50 text-slate-800 placeholder-slate-400 shadow-sm'}`}
                        />
                    </div>
                    <div className={`flex items-center gap-1 p-1.5 rounded-full border ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700/50' : 'bg-white border-slate-200 shadow-sm'}`}>
                        {['all', 'in-progress', 'completed'].map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition-colors ${filter === f ? (isDarkMode ? 'bg-zinc-700 text-white' : 'bg-slate-100 text-slate-900') : (isDarkMode ? 'text-zinc-500 hover:text-zinc-300' : 'text-slate-500 hover:text-slate-700')}`}
                            >
                                {f.replace('-', ' ')}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* COURSE GRID */}
            {filteredCourses.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    <AnimatePresence>
                        {filteredCourses.map((course, idx) => {
                            const progress = stats.progressMap[course._id] || 0;
                            const isCompleted = progress === 100;

                            return (
                                <motion.div
                                    key={course._id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    transition={{ delay: idx * 0.05 }}
                                    className={`glass-panel overflow-hidden group border transition-all hover:-translate-y-1 flex flex-col ${isDarkMode ? 'border-zinc-800' : 'border-slate-200'}`}
                                >
                                    <div className="relative h-48 overflow-hidden cursor-pointer" onClick={() => navigate(`/course/${course._id}`)}>
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent z-10" />
                                        <img src={course.imageUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&fit=crop'} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={course.title} />

                                        {/* Badges / Status */}
                                        <div className="absolute top-4 right-4 z-20 flex gap-2">
                                            {isCompleted && (
                                                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                                                    <CheckCircle2 size={12} /> Completed
                                                </span>
                                            )}
                                        </div>

                                        <div className="absolute bottom-4 left-4 right-4 z-20">
                                            <h3 className="text-lg font-bold text-white mb-2 leading-tight">{course.title}</h3>
                                            <div className="flex items-center gap-3">
                                                <div className="flex-grow h-1.5 rounded-full bg-white/20 overflow-hidden backdrop-blur-sm">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-1000 ${isCompleted ? 'bg-emerald-400' : 'bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.8)]'}`}
                                                        style={{ width: `${progress}%` }}
                                                    />
                                                </div>
                                                <span className="text-[10px] font-mono font-bold text-white">{progress}%</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className={`p-5 flex items-center justify-between flex-grow ${isDarkMode ? 'bg-zinc-900/80' : 'bg-white/80'}`}>
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isDarkMode ? 'bg-zinc-800 text-zinc-400' : 'bg-slate-100 text-slate-500'}`}>
                                                <BookOpen size={14} />
                                            </div>
                                            <div>
                                                <p className={`text-xs font-bold leading-none ${isDarkMode ? 'text-zinc-300' : 'text-slate-700'}`}>{course.lessons?.length || 0} Lessons</p>
                                                <p className={`text-[10px] uppercase font-bold tracking-widest mt-1 ${isDarkMode ? 'text-zinc-500' : 'text-slate-400'}`}>0 Modules Left</p>
                                            </div>
                                        </div>

                                        <div className="flex gap-2">
                                            {isCompleted && stats.certificates && stats.certificates.find(c => c.courseId.toString() === course._id) && (
                                                <a
                                                    href={`http://localhost:5000${stats.certificates.find(c => c.courseId.toString() === course._id).pdfUrl}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm ${isDarkMode ? 'bg-emerald-900/40 text-emerald-300 hover:bg-emerald-800/60' : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}`}
                                                >
                                                    <Award size={14} /> Certificate
                                                </a>
                                            )}
                                            <button
                                                onClick={() => navigate(`/course/${course._id}`)}
                                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm ${isCompleted ? (isDarkMode ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200') : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-blue-500/25 hover:shadow-lg'}`}
                                            >
                                                {isCompleted ? 'Review' : 'Continue'} <PlayCircle size={14} />
                                            </button>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>
                </div>
            ) : (
                <div className={`flex flex-col items-center justify-center py-20 px-4 text-center glass-panel ${isDarkMode ? 'bg-zinc-900/50 border-zinc-800 text-zinc-400' : 'bg-white/50 border-slate-200 text-slate-500'}`}>
                    <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 ${isDarkMode ? 'bg-zinc-800' : 'bg-slate-100'}`}>
                        <BookOpen size={32} />
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-current">No courses found</h3>
                    <p className="text-sm max-w-sm mb-6 opacity-80">
                        {searchTerm ? "We couldn't find any enrolled courses matching your search criteria." : "You haven't enrolled in any courses yet. Start your learning journey today!"}
                    </p>
                    {searchTerm ? (
                        <button onClick={() => setSearchTerm('')} className="text-blue-500 font-bold hover:underline">Clear Search</button>
                    ) : (
                        <Link to="/courses" className="px-6 py-3 rounded-full bg-blue-600 text-white font-bold hover:bg-blue-700 transition-colors">
                            Browse Catalog
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
};

export default MyCourses;
