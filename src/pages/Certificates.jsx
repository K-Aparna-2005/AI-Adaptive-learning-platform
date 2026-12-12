import React, { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Award, Download, Search, CheckCircle2, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

const Certificates = () => {
    const { user } = useContext(AuthContext);
    const [certificates, setCertificates] = useState([]);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const { isDarkMode } = useTheme();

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

                setCourses(coursesRes.data);
                
                // From the latest backend changes, stats route includes populated certificates array
                if (statsRes.data && statsRes.data.certificates) {
                    setCertificates(statsRes.data.certificates);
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
                <div className="w-8 h-8 border-2 border-emerald-200 border-t-emerald-500 rounded-full animate-spin" />
                <p className={`font-mono text-xs tracking-widest uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Loading Certificates</p>
            </div>
        </div>
    );

    // Filter and map certificates to include course details
    const mappedCertificates = certificates.map(cert => {
        const course = courses.find(c => c._id.toString() === cert.courseId.toString());
        return {
            ...cert,
            courseTitle: course ? course.title : 'Unknown Course',
            courseImage: course && course.imageUrl ? course.imageUrl : 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&fit=crop'
        };
    }).filter(cert => cert.courseTitle.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className={`max-w-[1440px] mx-auto p-4 md:p-6 lg:p-8 min-h-screen font-sans relative z-10`}>

            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <div>
                    <h1 className="text-3xl font-black tracking-tight mb-2">My Certificates</h1>
                    <p className={`text-sm font-medium ${isDarkMode ? 'text-zinc-400' : 'text-slate-500'}`}>
                        View and download your earned credentials.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative group w-full sm:w-64">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                        <input
                            type="text"
                            placeholder="Find a certificate..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className={`rounded-full pl-10 pr-4 py-2.5 w-full transition-all outline-none text-sm font-medium border ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700/50 focus:bg-zinc-800 text-white placeholder-zinc-500' : 'bg-white border-slate-200 focus:ring-4 focus:ring-emerald-100/50 text-slate-800 placeholder-slate-400 shadow-sm'}`}
                        />
                    </div>
                </div>
            </div>

            {/* CERTIFICATES GRID */}
            {mappedCertificates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    <AnimatePresence>
                        {mappedCertificates.map((cert, idx) => (
                            <motion.div
                                key={cert._id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95 }}
                                transition={{ delay: idx * 0.05 }}
                                className={`glass-panel overflow-hidden group border transition-all hover:-translate-y-2 flex flex-col ${isDarkMode ? 'border-zinc-800 hover:border-emerald-500/30' : 'border-slate-200 hover:border-emerald-500/30 shadow-sm hover:shadow-xl'}`}
                            >
                                <div className="relative h-48 overflow-hidden bg-zinc-100 dark:bg-zinc-800">
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-10" />
                                    <img src={cert.courseImage} className="w-full h-full object-cover group-hover:scale-110 group-hover:rotate-1 transition-transform duration-700 blur-[2px] opacity-60" alt="" />
                                    
                                    <div className="absolute inset-0 z-20 flex items-center justify-center">
                                        <Award size={64} strokeWidth={1} className="text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.8)]" />
                                    </div>

                                    {/* Issue Date Badge */}
                                    <div className="absolute top-4 right-4 z-20">
                                        <span className="bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-full text-[9px] text-white font-black uppercase tracking-widest border border-white/10">
                                            {new Date(cert.issueDate || cert.createdAt).toLocaleDateString()}
                                        </span>
                                    </div>

                                    <div className="absolute bottom-4 left-4 right-4 z-20">
                                        <h3 className="text-sm font-bold text-white mb-1 leading-tight line-clamp-2">{cert.courseTitle}</h3>
                                        <p className="text-[10px] font-mono font-bold text-emerald-300 uppercase tracking-widest">FL-{cert.courseId.substring(0,8).toUpperCase()}</p>
                                    </div>
                                </div>

                                <div className={`p-4 flex items-center justify-between flex-grow ${isDarkMode ? 'bg-zinc-900/80' : 'bg-white/80'}`}>
                                    <div className="flex items-center gap-2">
                                        <CheckCircle2 size={16} className="text-emerald-500" />
                                        <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-zinc-500' : 'text-slate-400'}`}>Official</span>
                                    </div>

                                    <a
                                        href={`http://localhost:5000${cert.pdfUrl}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        download
                                        className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all bg-emerald-600 text-white hover:bg-emerald-500 shadow-lg shadow-emerald-500/20 hover:shadow-emerald-500/40"
                                    >
                                        Download <Download size={14} />
                                    </a>
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            ) : (
                <div className={`flex flex-col items-center justify-center py-20 px-4 text-center glass-panel ${isDarkMode ? 'bg-zinc-900/50 border-zinc-800 text-zinc-400' : 'bg-white/50 border-slate-200 text-slate-500'}`}>
                    <div className={`w-24 h-24 rounded-full flex items-center justify-center mb-6 ${isDarkMode ? 'bg-zinc-800' : 'bg-slate-100'}`}>
                        <FileText size={40} className="text-emerald-500/50" />
                    </div>
                    <h3 className="text-xl font-bold mb-2 text-current">No certificates earned yet</h3>
                    <p className="text-sm max-w-sm mb-6 opacity-80">
                        {searchTerm ? "No certificates match your search query." : "Complete all lessons in a course to automatically earn your verified certificate!"}
                    </p>
                    {searchTerm ? (
                        <button onClick={() => setSearchTerm('')} className="text-emerald-500 font-bold hover:underline">Clear Search</button>
                    ) : (
                        <Link to="/courses" className="px-6 py-3 rounded-full bg-emerald-600 text-white font-bold hover:bg-emerald-500 transition-colors">
                            Explore Courses
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
};

export default Certificates;
