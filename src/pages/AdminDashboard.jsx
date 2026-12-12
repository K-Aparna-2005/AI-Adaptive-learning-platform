import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Users, Trash2, Award, BookOpen, Activity, LayoutDashboard, BrainCircuit, Library, Settings, HelpCircle, Bell, TrendingUp, Search, Download, Plus, Edit, X, PlayCircle, ClipboardList, CheckCircle, XCircle } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const AdminDashboard = () => {
    const { user } = useContext(AuthContext);
    const [students, setStudents] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const { isDarkMode } = useTheme();

    const location = useLocation();
    const currentHash = location.hash || '#analytics';

    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

    const [searchQuery, setSearchQuery] = useState('');

    const [courses, setCourses] = useState([]);
    const [showCourseModal, setShowCourseModal] = useState(false);
    const [courseForm, setCourseForm] = useState({
        title: '', description: '', imageUrl: '', category: '', difficultyLevel: 'Beginner', tags: '', lessons: []
    });
    const [isEditingCourse, setIsEditingCourse] = useState(false);
    const [editingCourseId, setEditingCourseId] = useState(null);
    const [lessonInput, setLessonInput] = useState({ title: '', youtubeId: '' });

    const [courseRequests, setCourseRequests] = useState([]);
    const [generatingRequestId, setGeneratingRequestId] = useState(null);

    useEffect(() => {
        fetchStudents();
    }, []);

    const fetchStudents = async () => {
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const config = { headers: { Authorization: `Bearer ${token}` } };
            
            // Parallel fetches for speed
            const [usersRes, analyticsRes, coursesRes, requestsRes] = await Promise.all([
                axios.get('http://localhost:5000/api/courses/admin/users', config),
                axios.get('http://localhost:5000/api/courses/admin/analytics', config),
                axios.get('http://localhost:5000/api/courses', config),
                axios.get('http://localhost:5000/api/course-requests', config)
            ]);
            
            setStudents(usersRes.data);
            setAnalytics(analyticsRes.data);
            setCourses(coursesRes.data);
            setCourseRequests(requestsRes.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddLesson = () => {
        if (!lessonInput.title || !lessonInput.youtubeId) {
            alert('Please provide both Lesson Title and YouTube Video ID');
            return;
        }
        setCourseForm(prev => ({
            ...prev,
            lessons: [...prev.lessons, { title: lessonInput.title, youtubeId: lessonInput.youtubeId }]
        }));
        setLessonInput({ title: '', youtubeId: '' });
    };

    const handleRemoveLesson = (indexToRemove) => {
        setCourseForm(prev => ({
            ...prev,
            lessons: prev.lessons.filter((_, idx) => idx !== indexToRemove)
        }));
    };

    const handleCourseSubmit = async (e) => {
        e.preventDefault();
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const config = { headers: { Authorization: `Bearer ${token}` } };
            
            // Format tags string to array
            const formattedForm = { ...courseForm };
            if (typeof formattedForm.tags === 'string') {
                formattedForm.tags = formattedForm.tags.split(',').map(t => t.trim()).filter(t => t);
            }

            if (isEditingCourse) {
                const res = await axios.put(`http://localhost:5000/api/courses/${editingCourseId}`, formattedForm, config);
                setCourses(courses.map(c => c._id === editingCourseId ? res.data : c));
                alert("Course Updated Successfully");
            } else {
                const res = await axios.post('http://localhost:5000/api/courses', formattedForm, config);
                setCourses([...courses, res.data]);
                alert("Course Added Successfully");
            }
            setShowCourseModal(false);
            setCourseForm({ title: '', description: '', imageUrl: '', category: '', difficultyLevel: 'Beginner', tags: '', lessons: [] });
            setIsEditingCourse(false);
            setEditingCourseId(null);
        } catch (error) {
            console.error(error);
            alert("Failed to save course.");
        }
    };

    const handleDeleteCourse = async (id) => {
        if (!window.confirm("Are you sure you want to completely erase this course?")) return;
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const config = { headers: { Authorization: `Bearer ${token}` } };
            await axios.delete(`http://localhost:5000/api/courses/${id}`, config);
            setCourses(courses.filter(c => c._id !== id));
        } catch (error) {
            console.error(error);
            alert("Failed to delete course.");
        }
    };

    const handleApproveRequest = async (id) => {
        if (!window.confirm("Approve this idea? AI will immediately formulate lessons and fetch YouTube videos. This typically takes 5-15 seconds.")) return;
        setGeneratingRequestId(id);
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const config = { headers: { Authorization: `Bearer ${token}` } };
            const res = await axios.put(`http://localhost:5000/api/course-requests/${id}/approve`, {}, config);
            
            // update requests state
            setCourseRequests(courseRequests.map(req => req._id === id ? { ...req, status: 'Approved', courseId: res.data.course } : req));
            
            // optionally refresh courses to add the new course
            setCourses([...courses, res.data.course]);
            alert("Course successfully generated and added to library!");
        } catch (error) {
            console.error("Failed to approve/generate", error);
            alert("Failed to generate course. " + (error.response?.data?.message || 'AI Timeout'));
        } finally {
            setGeneratingRequestId(null);
        }
    };

    const handleDeleteRequest = async (id) => {
        if (!window.confirm("Are you sure you want to delete this request?")) return;
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const config = { headers: { Authorization: `Bearer ${token}` } };
            await axios.delete(`http://localhost:5000/api/course-requests/${id}`, config);
            setCourseRequests(courseRequests.filter(req => req._id !== id));
        } catch (error) {
            console.error(error);
            alert("Failed to delete request.");
        }
    };

    const openEditModal = (course) => {
        setIsEditingCourse(true);
        setEditingCourseId(course._id);
        const tagsString = Array.isArray(course.tags) ? course.tags.join(', ') : course.tags;
        setCourseForm({ ...course, tags: tagsString || '' });
        setShowCourseModal(true);
    };

    if (loading) return (
        <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-[#050505]' : 'bg-[#f0f4f8]'}`}>
            <div className={`w-10 h-10 border-4 border-zinc-200 border-t-indigo-600 rounded-full animate-spin ${isDarkMode ? 'dark:border-zinc-800 dark:border-t-indigo-500' : ''}`} />
        </div>
    );

    return (
        <div className={`min-h-screen p-4 md:p-8 font-sans transition-colors duration-500 ${isDarkMode ? 'bg-[#050505] text-zinc-100' : 'bg-[#f0f4f8] text-zinc-900'}`}>
            <div className="max-w-[1440px] mx-auto space-y-8">

                {/* Header Card */}
                <div className={`rounded-[2rem] p-10 flex flex-col md:flex-row md:items-center justify-between border shadow-lg relative overflow-hidden ${isDarkMode ? 'bg-gradient-to-r from-zinc-900 via-zinc-900 to-indigo-950 border-zinc-800' : 'bg-gradient-to-r from-white via-white to-indigo-50 border-zinc-200'}`}>
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl translate-y-1/2 -translate-x-1/3 pointer-events-none"></div>
                    <div className="relative z-10">
                        <h1 className="text-4xl font-extrabold flex items-center gap-4 tracking-tight">
                            <div className="p-3 bg-indigo-500/10 rounded-2xl ring-1 ring-indigo-500/20 shadow-inner">
                                <LayoutDashboard size={36} className="text-indigo-500" />
                            </div>
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-500 to-purple-600">Admin Control Center</span>
                        </h1>
                        <p className={`mt-3 text-base font-medium ml-[76px] ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Executive overview of platform health and demographics</p>
                    </div>
                </div>

                {/* Executive Analytics Dashboard View */}
                {analytics && currentHash === '#analytics' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left Column (Main Focus & Metrics) */}
                        <div className="lg:col-span-2 space-y-8">
                            
                            {/* Admin Focus Layer (Animated Greeting) */}
                            <div className={`p-8 rounded-[2rem] border relative overflow-hidden shadow-lg ${isDarkMode ? 'bg-gradient-to-br from-zinc-900 to-black border-zinc-800' : 'bg-gradient-to-br from-blue-900 to-indigo-950 border-blue-900 text-white'}`}>
                                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
                                <div className="relative z-10">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></div>
                                        <div className={`text-xs font-bold tracking-widest uppercase ${isDarkMode ? 'text-zinc-500' : 'text-blue-300'}`}>System Monitor Active</div>
                                    </div>
                                    <h2 className="text-3xl font-black mb-3 text-white">
                                        {greeting}, Admin.
                                    </h2>
                                    <p className={`font-medium max-w-md ${isDarkMode ? 'text-zinc-400' : 'text-blue-200'}`}>
                                        Global platform telemetry looks stable. You have <span className="font-bold text-white">{analytics.totalUsers} active learners</span> pushing momentum across the grid today.
                                    </p>
                                </div>
                            </div>

                            {/* 2-Pillar Executive Metrics */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                {/* Learners Card */}
                                <div className={`group rounded-3xl p-6 border shadow-sm relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${isDarkMode ? 'bg-gradient-to-br from-zinc-900 to-zinc-950 border-zinc-800 hover:border-blue-500/30 hover:shadow-blue-500/10' : 'bg-white border-zinc-200 hover:border-blue-200 hover:shadow-blue-100'}`}>
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-blue-500/20 transition-colors duration-500"></div>
                                    <div className="flex items-center gap-4 mb-6 relative z-10">
                                        <div className="p-3 rounded-2xl bg-blue-100 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 ring-1 ring-blue-500/20 group-hover:scale-110 transition-transform duration-300">
                                            <Users size={24} />
                                        </div>
                                        <div>
                                            <h3 className={`text-xs font-bold tracking-widest uppercase ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Total Learners</h3>
                                        </div>
                                    </div>
                                    <div className="text-4xl font-black tracking-tight">{analytics.totalUsers}</div>
                                </div>

                                {/* Courses Card */}
                                <div className={`group rounded-3xl p-6 border shadow-sm relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${isDarkMode ? 'bg-gradient-to-br from-zinc-900 to-zinc-950 border-zinc-800 hover:border-purple-500/30 hover:shadow-purple-500/10' : 'bg-white border-zinc-200 hover:border-purple-200 hover:shadow-purple-100'}`}>
                                    <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 group-hover:bg-purple-500/20 transition-colors duration-500"></div>
                                    <div className="flex items-center gap-4 mb-6 relative z-10">
                                        <div className="p-3 rounded-2xl bg-purple-100 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 ring-1 ring-purple-500/20 group-hover:scale-110 transition-transform duration-300">
                                            <Library size={24} />
                                        </div>
                                        <div>
                                            <h3 className={`text-xs font-bold tracking-widest uppercase ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>Active Courses</h3>
                                        </div>
                                    </div>
                                    <div className="text-4xl font-black tracking-tight">{analytics.totalCourses}</div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column (Diagnostics) */}
                        <div className="space-y-8">
                            <div className={`rounded-[2rem] p-8 border shadow-lg ${isDarkMode ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-slate-200'}`}>
                                <h3 className="text-lg font-black tracking-tight mb-8">System Diagnostics</h3>
                                
                                <div className="space-y-8">
                                    {/* DB Load */}
                                    <div>
                                        <div className="flex justify-between items-end mb-2">
                                            <div className="flex items-center gap-3 text-sm font-bold opacity-70">
                                                <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center">
                                                    <LayoutDashboard size={14} className="text-blue-500" />
                                                </div>
                                                Database Load
                                            </div>
                                            <span className="font-black text-blue-500">24%</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                            <div className="h-full bg-blue-500 w-[24%] rounded-full animate-pulse"></div>
                                        </div>
                                    </div>

                                    {/* Server Stress */}
                                    <div>
                                        <div className="flex justify-between items-end mb-2">
                                            <div className="flex items-center gap-3 text-sm font-bold opacity-70">
                                                <div className="w-8 h-8 rounded-lg bg-orange-500/10 flex items-center justify-center">
                                                    <Activity size={14} className="text-orange-500" />
                                                </div>
                                                API Traffic
                                            </div>
                                            <span className="font-black text-orange-500">Low</span>
                                        </div>
                                        <div className="flex gap-1 h-3">
                                            {[...Array(20)].map((_, i) => (
                                                <div key={i} className={`flex-1 rounded-sm ${i < 6 ? 'bg-orange-500' : 'bg-zinc-100 dark:bg-zinc-800'}`}></div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Main Views Container */}
                
                {/* USER REGISTRY VIEW */}
                {currentHash === '#users' && (
                <div className={`rounded-[2rem] border shadow-xl overflow-hidden transition-all duration-300 ${isDarkMode ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-zinc-200'}`}>
                    <div className={`px-8 py-6 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDarkMode ? 'border-zinc-800 bg-zinc-900/80 backdrop-blur-md' : 'border-zinc-100 bg-zinc-50/80 backdrop-blur-md'}`}>
                        <h2 className="text-xl font-bold flex items-center gap-3 whitespace-nowrap">
                            <Users size={22} className="text-zinc-500" />
                            User Management
                        </h2>
                        
                        <div className="flex items-center gap-3 w-full md:w-auto">
                            <div className="relative flex-1 md:w-64">
                                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
                                <input 
                                    type="text" 
                                    placeholder="Search users..." 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className={`w-full pl-10 pr-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-all ${isDarkMode ? 'bg-black/50 border-zinc-800 focus:border-blue-500' : 'bg-white border-zinc-200 focus:border-blue-400'}`}
                                />
                            </div>
                            <button className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${isDarkMode ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700' : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'}`}>
                                <Download size={16} /> Export CSV
                            </button>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full text-left">
                            <thead className={`text-xs font-bold uppercase tracking-widest ${isDarkMode ? 'bg-zinc-900/50 text-zinc-500 border-b border-zinc-800' : 'bg-zinc-50 text-zinc-500 border-b border-zinc-200'}`}>
                                <tr>
                                    <th scope="col" className="px-8 py-5">Identity</th>
                                    <th scope="col" className="px-8 py-5">Metrics & Engagement</th>
                                    <th scope="col" className="px-8 py-5">System Entry Date</th>
                                    <th scope="col" className="px-8 py-5 text-right flex-1">Actions</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y text-sm font-medium ${isDarkMode ? 'divide-zinc-800/60' : 'divide-zinc-100'}`}>
                                {students.length === 0 ? (
                                    <tr>
                                        <td colSpan="4" className={`px-8 py-16 text-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>
                                            <div className="flex flex-col items-center gap-3">
                                                <Users size={32} className="opacity-50" />
                                                <p>No entities found in registry.</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    students.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()) || s.email.toLowerCase().includes(searchQuery.toLowerCase())).map(student => (
                                        <tr key={student._id} className={`transition-colors duration-200 ${isDarkMode ? 'hover:bg-zinc-800/40' : 'hover:bg-zinc-50'}`}>
                                            <td className="px-8 py-6 flex items-center gap-5">
                                                <div className={`h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center text-lg font-bold shadow-sm ${isDarkMode ? 'bg-zinc-800 text-zinc-200 border border-zinc-700' : 'bg-white text-zinc-700 border border-zinc-200'}`}>
                                                    {student.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-base">{student.name}</div>
                                                    <div className={`mt-1 text-sm ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>{student.email}</div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex gap-4">
                                                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${isDarkMode ? 'bg-zinc-800/50' : 'bg-zinc-100'}`}>
                                                        <BookOpen size={16} className="text-blue-500" /> 
                                                        <span className={isDarkMode ? 'text-zinc-300' : 'text-zinc-700'}>{student.enrolledCourses?.length || 0} enrolled</span>
                                                    </div>
                                                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg ${isDarkMode ? 'bg-zinc-800/50' : 'bg-zinc-100'}`}>
                                                        <Award size={16} className="text-emerald-500" /> 
                                                        <span className={isDarkMode ? 'text-zinc-300' : 'text-zinc-700'}>{student.certificates?.length || 0} earned</span>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className={`px-8 py-6 text-sm font-medium ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
                                                {new Date(student.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                                            </td>
                                            <td className="px-8 py-6 text-right">
                                                <button
                                                    onClick={() => handleDelete(student._id)}
                                                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${isDarkMode ? 'text-red-400 hover:text-red-300 hover:bg-red-500/10 border border-transparent hover:border-red-500/20' : 'text-red-600 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200'}`}
                                                >
                                                    <Trash2 size={16} /> Remove
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                )}

                {/* DEMAND LOGISTICS VIEWS REMOVED */}

                {/* NEW COURSE MANAGEMENT VIEW */}
                {currentHash === '#courses' && (
                <div className={`rounded-[2rem] border shadow-xl overflow-hidden transition-all duration-300 p-8 min-h-[400px] ${isDarkMode ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-zinc-200'}`}>
                    <div className="flex justify-between items-center mb-8">
                        <div>
                            <h2 className="text-2xl font-black mb-1 flex items-center gap-3"><Library size={24} className="text-orange-500" /> Course Library</h2>
                            <p className="text-sm font-medium opacity-70">Manage syllabus content, structures, and linked projects.</p>
                        </div>
                        <button onClick={() => {
                            setCourseForm({ title: '', description: '', imageUrl: '', category: '', difficultyLevel: 'Beginner', tags: '', lessons: [] });
                            setIsEditingCourse(false);
                            setShowCourseModal(true);
                        }} className="px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 bg-gradient-to-r from-orange-500 to-pink-500 text-white shadow-lg shadow-orange-500/30 transition-transform hover:scale-105 active:scale-95">
                            <Plus size={18} /> Add New Course
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {courses.map(course => (
                            <div key={course._id} className={`flex flex-col h-full rounded-2xl overflow-hidden border shadow-sm hover:shadow-md transition-shadow ${isDarkMode ? 'bg-zinc-800/40 border-zinc-700/50' : 'bg-slate-50 border-slate-200'}`}>
                                <div className="h-32 w-full bg-zinc-200 dark:bg-zinc-800 relative">
                                    <img src={course.imageUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&fit=crop'} alt={course.title} className="w-full h-full object-cover" />
                                    <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-md text-white text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md">{course.difficultyLevel}</div>
                                </div>
                                <div className="p-5 flex flex-col flex-1">
                                    <h3 className="font-bold text-lg leading-tight mb-2">{course.title}</h3>
                                    <p className="text-xs opacity-60 line-clamp-2 mb-4">{course.description}</p>
                                    
                                    <div className="mt-auto flex items-center justify-between pt-4 border-t border-slate-200 dark:border-zinc-700">
                                        <div className="text-xs font-bold text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                                            <PlayCircle size={14} /> {course.lessons?.length || 0} Projects/Lessons
                                        </div>
                                        <div className="flex gap-2">
                                            <button onClick={() => openEditModal(course)} className="p-1.5 rounded-lg text-blue-500 hover:bg-blue-500/10 transition-colors"><Edit size={16} /></button>
                                            <button onClick={() => handleDeleteCourse(course._id)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10 transition-colors"><Trash2 size={16} /></button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    {courses.length === 0 && (
                        <div className="py-20 text-center opacity-50 flex flex-col items-center">
                            <BookOpen size={48} className="mb-4" />
                            <p className="font-bold text-lg">Your library is currently empty.</p>
                            <p className="text-sm">Initiate course architecture by mapping a new course.</p>
                        </div>
                    )}
                </div>
                )}

                {/* COURSE REQUESTS VIEW */}
                {currentHash === '#course-requests' && (
                <div className={`rounded-[2rem] border shadow-xl overflow-hidden transition-all duration-300 p-8 min-h-[400px] ${isDarkMode ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-zinc-200'}`}>
                    <div className="flex justify-between items-center mb-8">
                        <div>
                            <h2 className="text-2xl font-black mb-1 flex items-center gap-3"><ClipboardList size={24} className="text-blue-500" /> Topic Suggestions & Requests</h2>
                            <p className="text-sm font-medium opacity-70">Approve user requests. A generative AI agent will architect the syllabus and map Youtube media automatically.</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {courseRequests.length === 0 ? (
                            <div className="py-20 text-center opacity-50 flex flex-col items-center">
                                <ClipboardList size={48} className="mb-4 text-zinc-400" />
                                <p className="font-bold text-lg">No topic requests pending.</p>
                            </div>
                        ) : (
                            courseRequests.map(req => (
                                <div key={req._id} className={`p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-6 transition-all ${isDarkMode ? 'bg-zinc-800/40 border-zinc-700/50' : 'bg-slate-50 border-slate-200'}`}>
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="font-bold text-xl">{req.topic}</h3>
                                            <span className={`px-2 py-0.5 rounded text-[10px] uppercase font-black tracking-widest border ${req.status === 'Pending' ? 'bg-orange-500/10 text-orange-500 border-orange-500/20' : req.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                                                {req.status}
                                            </span>
                                        </div>
                                        {req.description && <p className="text-sm opacity-70 mb-3 block border-l-2 pl-3 dark:border-zinc-700">{req.description}</p>}
                                        <div className="text-[11px] font-bold tracking-widest uppercase opacity-50 flex items-center gap-2">
                                            <span>Requested by: {req.student?.name || 'Unknown'}</span>
                                            <span>•</span>
                                            <span>{new Date(req.createdAt).toLocaleDateString()}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 shrink-0 pt-4 md:pt-0 border-t md:border-none dark:border-zinc-700">
                                        {req.status === 'Pending' ? (
                                            generatingRequestId === req._id ? (
                                                <div className="flex items-center gap-3 px-6 py-2.5 rounded-xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
                                                    <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                                                    <span className="font-bold text-sm tracking-wider uppercase">Generating...</span>
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-2">
                                                    <button onClick={() => handleApproveRequest(req._id)} className="px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm bg-blue-600 hover:bg-blue-500 shadow-xl shadow-blue-500/20 text-white transition-all">
                                                        <BrainCircuit size={16} /> Approve & Generate
                                                    </button>
                                                    <button onClick={() => handleDeleteRequest(req._id)} className="p-2.5 rounded-xl text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all" title="Delete Request">
                                                        <Trash2 size={20} />
                                                    </button>
                                                </div>
                                            )
                                        ) : req.status === 'Approved' && req.courseId ? (
                                            <div className="flex items-center gap-2">
                                                <button onClick={() => window.location.hash = '#courses'} className="px-6 py-2.5 rounded-xl font-bold flex items-center gap-2 text-sm bg-zinc-800 hover:bg-zinc-700 dark:bg-zinc-200 dark:hover:bg-white dark:text-zinc-900 border text-white transition-all">
                                                    <Library size={16} /> Locate in Library
                                                </button>
                                                <button onClick={() => handleDeleteRequest(req._id)} className="p-2.5 rounded-xl text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all" title="Delete Request">
                                                    <Trash2 size={20} />
                                                </button>
                                            </div>
                                        ) : (
                                            <button onClick={() => handleDeleteRequest(req._id)} className="p-2.5 rounded-xl text-red-500 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all" title="Delete Request">
                                                <Trash2 size={20} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
                )}



                {/* PLACEHOLDERS FOR REMAINING PANELS */}
                {['#notifications', '#settings'].includes(currentHash) && (
                <div className={`rounded-[2rem] border shadow-xl overflow-hidden transition-all duration-300 p-12 flex flex-col items-center justify-center min-h-[400px] ${isDarkMode ? 'bg-zinc-900/80 border-zinc-800 text-zinc-500' : 'bg-white border-zinc-200 text-slate-400'}`}>
                    <div className="p-6 rounded-full bg-blue-500/10 mb-6">
                        <Settings size={48} className="text-blue-500 animate-[spin_10s_linear_infinite]" />
                    </div>
                    <h2 className="text-3xl font-black mb-3 text-current uppercase tracking-tight">{currentHash.replace('#', '')} Pipeline</h2>
                    <p className="font-medium max-w-md text-center opacity-70">This module is part of the next development phase. User interfaces are locked until the underlying backend architecture is integrated.</p>
                </div>
                )}
            </div>

            {/* SCHEDULE MODAL REMOVED */}

            {/* CREATE / EDIT COURSE MODAL */}
            {showCourseModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 lg:p-8 bg-black/60 backdrop-blur-sm">
                    <div className={`w-full max-w-3xl max-h-full overflow-y-auto rounded-3xl p-6 lg:p-8 shadow-2xl relative custom-scrollbar border ${isDarkMode ? 'bg-zinc-900 border-zinc-800 text-white' : 'bg-white border-slate-200 text-slate-900'}`}>
                        <button onClick={() => setShowCourseModal(false)} className="absolute top-4 right-4 p-2 rounded-full hover:bg-zinc-500/20 transition-colors">
                            <X size={20} className="opacity-50" />
                        </button>
                        
                        <h2 className="text-2xl font-black mb-6 flex items-center gap-2">
                            <Library className="text-orange-500" size={24} /> {isEditingCourse ? 'Edit Course Framework' : 'Architect New Course'}
                        </h2>

                        <form onSubmit={handleCourseSubmit} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Basic Info */}
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Course Title</label>
                                        <input type="text" required value={courseForm.title} onChange={e => setCourseForm({...courseForm, title: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border text-sm font-medium outline-none ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700 focus:border-orange-500' : 'bg-slate-50 border-slate-200 focus:border-orange-500'}`} placeholder="e.g. Master React 18" />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Description</label>
                                        <textarea required rows="3" value={courseForm.description} onChange={e => setCourseForm({...courseForm, description: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border text-sm font-medium outline-none custom-scrollbar ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700 focus:border-orange-500' : 'bg-slate-50 border-slate-200 focus:border-orange-500'}`} placeholder="Course overview..." />
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Cover Image URL</label>
                                        <input type="url" value={courseForm.imageUrl} onChange={e => setCourseForm({...courseForm, imageUrl: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border text-sm font-medium outline-none ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700 focus:border-orange-500' : 'bg-slate-50 border-slate-200 focus:border-orange-500'}`} placeholder="https://..." />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Category</label>
                                            <input type="text" value={courseForm.category} onChange={e => setCourseForm({...courseForm, category: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border text-sm font-medium outline-none ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700 focus:border-orange-500' : 'bg-slate-50 border-slate-200 focus:border-orange-500'}`} placeholder="e.g. Programming" />
                                        </div>
                                        <div>
                                            <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Difficulty</label>
                                            <select value={courseForm.difficultyLevel} onChange={e => setCourseForm({...courseForm, difficultyLevel: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border text-sm font-bold outline-none ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700 focus:border-orange-500' : 'bg-slate-50 border-slate-200 focus:border-orange-500'}`}>
                                                <option>Beginner</option>
                                                <option>Intermediate</option>
                                                <option>Advanced</option>
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-[10px] font-black uppercase tracking-widest opacity-50 mb-1">Tags (Comma separated)</label>
                                        <input type="text" value={courseForm.tags} onChange={e => setCourseForm({...courseForm, tags: e.target.value})} className={`w-full px-4 py-2.5 rounded-xl border text-sm font-medium outline-none ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700 focus:border-orange-500' : 'bg-slate-50 border-slate-200 focus:border-orange-500'}`} placeholder="HTML, CSS, JS..." />
                                    </div>
                                </div>

                                {/* Lessons / Projects Integration */}
                                <div>
                                    <div className="mb-4">
                                        <label className="block text-sm font-black mb-1 flex items-center gap-2"><PlayCircle size={16} className="text-red-500"/> Syllabus & Video Projects</label>
                                        <p className="text-[10px] uppercase font-bold tracking-widest opacity-50">Wire up YouTube video IDs as lessons/projects</p>
                                    </div>
                                    
                                    <div className={`p-4 rounded-2xl mb-4 border border-dashed ${isDarkMode ? 'bg-zinc-800/30 border-zinc-700' : 'bg-slate-50 border-slate-300'}`}>
                                        <div className="space-y-3">
                                            <input type="text" placeholder="Project / Lesson Title" value={lessonInput.title} onChange={e => setLessonInput({...lessonInput, title: e.target.value})} className={`w-full px-3 py-2 rounded-lg border text-sm outline-none ${isDarkMode ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-slate-200'}`} />
                                            <div className="flex gap-2">
                                                <input type="text" placeholder="YouTube ID (eg: dGcsHhl...)" value={lessonInput.youtubeId} onChange={e => setLessonInput({...lessonInput, youtubeId: e.target.value})} className={`w-full px-3 py-2 rounded-lg border text-sm outline-none ${isDarkMode ? 'bg-zinc-900 border-zinc-700' : 'bg-white border-slate-200'}`} />
                                                <button type="button" onClick={handleAddLesson} className="px-4 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg flex items-center justify-center font-black dark:bg-zinc-200 dark:text-zinc-900 dark:hover:bg-white"><Plus size={16}/></button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Lessons List rendering */}
                                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                        {courseForm.lessons.length === 0 ? (
                                            <div className="text-center py-4 opacity-40 text-xs font-bold border rounded-xl border-dashed">No projects added yet.</div>
                                        ) : (
                                            courseForm.lessons.map((lesson, idx) => (
                                                <div key={idx} className={`p-3 rounded-xl flex items-center justify-between border ${isDarkMode ? 'bg-zinc-800/80 border-zinc-700' : 'bg-white border-slate-200'}`}>
                                                    <div className="overflow-hidden pr-3">
                                                        <div className="text-sm font-bold truncate">{idx + 1}. {lesson.title}</div>
                                                        <div className="text-[10px] uppercase font-black tracking-widest opacity-50 truncate">YT ID: {lesson.youtubeId}</div>
                                                    </div>
                                                    <button type="button" onClick={() => handleRemoveLesson(idx)} className="p-1.5 rounded-md hover:bg-red-500/10 text-red-500 shrink-0"><Trash2 size={14}/></button>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                            
                            <div className="pt-6 border-t dark:border-zinc-800 flex justify-end gap-3">
                                <button type="button" onClick={() => setShowCourseModal(false)} className={`px-6 py-3 rounded-xl font-bold text-sm ${isDarkMode ? 'hover:bg-zinc-800' : 'hover:bg-slate-100'}`}>Cancel</button>
                                <button type="submit" className="px-8 py-3 rounded-xl font-bold text-sm bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20">{isEditingCourse ? 'Update Architecture' : 'Publish Course'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminDashboard;

