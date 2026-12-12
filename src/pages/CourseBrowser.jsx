import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import {
    BookOpen,
    Search,
    ArrowRight,
    Filter,
    Layers
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';

const CourseBrowser = () => {
    const { user } = useContext(AuthContext);
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');

    useEffect(() => {
        const fetchCourses = async () => {
            try {
                const storedUser = localStorage.getItem('olms_user');
                const token = storedUser ? JSON.parse(storedUser).token : '';
                const config = { headers: { Authorization: `Bearer ${token}` } };
                const res = await axios.get('http://localhost:5000/api/courses', config);
                setCourses(res.data);
            } catch (err) {
                console.error('Error fetching courses:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchCourses();
    }, []);

    const filteredCourses = filter === 'all'
        ? courses
        : courses.filter(c => c.category === filter);

    if (loading) return (
        <div className="min-h-[60vh] flex items-center justify-center">
            <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin" />
                <p className="text-slate-500 font-bold text-sm animate-pulse uppercase tracking-widest">Loading Catalog...</p>
            </div>
        </div>
    );

    const categories = ['all', ...new Set(courses.map(c => c.category))];

    return (
        <div className="max-w-7xl mx-auto space-y-10 pb-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Browse Courses</h1>
                    <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">
                        Explore our premium technical courses and start learning today.
                    </p>
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto no-scrollbar">
                <div className="flex gap-8">
                    {categories.map(cat => (
                        <button
                            key={cat}
                            onClick={() => setFilter(cat)}
                            className={`text-sm font-black uppercase tracking-wider pb-4 transition-all relative ${filter === cat
                                    ? 'text-blue-600 dark:text-blue-400'
                                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                                }`}
                        >
                            {cat}
                            {filter === cat && (
                                <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-1 bg-blue-600 dark:bg-blue-400 rounded-full" />
                            )}
                        </button>
                    ))}
                </div>
            </div>

            {/* Course Grid */}
            <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                <AnimatePresence mode="popLayout">
                    {filteredCourses.length > 0 ? filteredCourses.map((course, idx) => (
                        <motion.div
                            key={course._id}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="group bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden border border-slate-100 dark:border-slate-800 shadow-xl hover:shadow-2xl hover:-translate-y-2 transition-all duration-300"
                        >
                            <div className="h-52 relative overflow-hidden">
                                <img
                                    src={course.imageUrl}
                                    alt={course.title}
                                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
                                <div className="absolute bottom-6 left-6 right-6">
                                    <span className="px-3 py-1 bg-blue-600 text-[10px] font-black uppercase tracking-widest text-white rounded-full">
                                        {course.category}
                                    </span>
                                    <h3 className="text-xl font-black text-white leading-tight mt-2">{course.title}</h3>
                                </div>
                            </div>

                            <div className="p-8">
                                <p className="text-slate-500 dark:text-slate-400 text-sm line-clamp-2 mb-6 font-medium">
                                    Master {course.title} with industry-expert instructors and real-world projects.
                                </p>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                                        <BookOpen size={14} />
                                        <span>{course.lessons?.length || 0} Lessons</span>
                                    </div>
                                    <Link
                                        to={`/course/${course._id}`}
                                        className="flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-slate-800 hover:bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest rounded-2xl transition-all group/btn"
                                    >
                                        Explore
                                        <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                                    </Link>
                                </div>
                            </div>
                        </motion.div>
                    )) : (
                        <div className="col-span-full py-20 text-center">
                            <Layers className="mx-auto h-16 w-16 text-slate-300 mb-4" />
                            <h3 className="text-2xl font-black text-slate-400">No courses in this category</h3>
                        </div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
};

export default CourseBrowser;
