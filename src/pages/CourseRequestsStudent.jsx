import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';
import { ClipboardList, Plus, Search, BookOpen, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CourseRequestsStudent = () => {
    const [topic, setTopic] = useState('');
    const [description, setDescription] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { isDarkMode } = useTheme();
    const navigate = useNavigate();



    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const res = await axios.post('http://localhost:5000/api/course-requests', {
                topic,
                description
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setTopic('');
            setDescription('');
        } catch (error) {
            console.error("Failed to submit request", error);
            alert("Failed to submit request.");
        } finally {
            setIsSubmitting(false);
        }
    };



    return (
        <div className={`min-h-screen p-4 md:p-8 font-sans transition-colors duration-500 ${isDarkMode ? 'bg-[#050505] text-zinc-100' : 'bg-[#f0f4f8] text-zinc-900'}`}>
            <div className="max-w-6xl mx-auto space-y-8">
                
                {/* Header */}
                <div className={`rounded-[2rem] p-10 flex flex-col md:flex-row md:items-center justify-between border shadow-lg relative overflow-hidden ${isDarkMode ? 'bg-gradient-to-r from-zinc-900 via-zinc-900 to-indigo-950 border-zinc-800' : 'bg-gradient-to-r from-white via-white to-blue-50 border-zinc-200'}`}>
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none"></div>
                    <div className="relative z-10">
                        <h1 className="text-4xl font-extrabold flex items-center gap-4 tracking-tight">
                            <div className="p-3 bg-blue-500/10 rounded-2xl ring-1 ring-blue-500/20 shadow-inner">
                                <ClipboardList size={36} className="text-blue-500" />
                            </div>
                            <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-500 to-indigo-600">Course Requests</span>
                        </h1>
                        <p className={`mt-3 text-base font-medium ml-[76px] ${isDarkMode ? 'text-zinc-400' : 'text-zinc-500'}`}>
                            Suggest topics you want to learn. Our AI will map a structured course with lessons instantly upon admin approval!
                        </p>
                    </div>
                </div>

                <div className="max-w-2xl mx-auto w-full">
                    <div className={`p-8 md:p-10 rounded-[2.5rem] border shadow-2xl relative overflow-hidden transition-all duration-500 hover:shadow-blue-500/5 ${isDarkMode ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-zinc-200'}`}>
                        {/* Decorative Background Element */}
                        <div className="absolute -top-24 -right-24 w-64 h-64 bg-blue-600/5 rounded-full blur-3xl pointer-events-none"></div>
                        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none"></div>

                        <h2 className="text-2xl font-black mb-8 flex items-center gap-3">
                            <div className="p-2 bg-blue-500/20 rounded-xl">
                                <Plus size={24} className="text-blue-500" />
                            </div>
                            Propose New Topic
                        </h2>
                        
                        <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-widest opacity-50 mb-3 ml-1">Topic / Area of Interest</label>
                                <input 
                                    type="text" 
                                    required 
                                    value={topic}
                                    onChange={(e) => setTopic(e.target.value)}
                                    className={`w-full px-5 py-4 rounded-2xl border text-base font-medium outline-none transition-all duration-300 ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700/50 focus:border-blue-500 focus:bg-zinc-800 text-white' : 'bg-slate-50 border-slate-200 focus:border-blue-500 focus:bg-white text-slate-900'}`} 
                                    placeholder="e.g. Master Rust Programming" 
                                />
                            </div>
                            <div>
                                <label className="block text-[11px] font-black uppercase tracking-widest opacity-50 mb-3 ml-1">Details (Optional)</label>
                                <textarea 
                                    rows="5" 
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    className={`w-full px-5 py-4 rounded-2xl border text-base font-medium outline-none transition-all duration-300 ${isDarkMode ? 'bg-zinc-800/50 border-zinc-700/50 focus:border-blue-500 focus:bg-zinc-800 text-white' : 'bg-slate-50 border-slate-200 focus:border-blue-500 focus:bg-white text-slate-900'}`} 
                                    placeholder="What specifically do you want the AI to map out?" 
                                />
                            </div>
                            <button 
                                type="submit" 
                                disabled={isSubmitting}
                                className={`w-full py-4.5 rounded-2xl font-black text-base shadow-2xl flex items-center justify-center gap-3 transition-all duration-300 group ${isSubmitting ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-500/25 hover:-translate-y-1 active:scale-95'}`}
                            >
                                {isSubmitting ? (
                                    <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        <span>Submitting...</span>
                                    </div>
                                ) : (
                                    <>
                                        Submit Request
                                        <Plus size={20} className="transition-transform group-hover:rotate-90" />
                                    </>
                                )}
                            </button>
                        </form>

                        <div className={`mt-8 p-4 rounded-2xl border text-center ${isDarkMode ? 'bg-blue-500/5 border-blue-500/10 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'}`}>
                            <p className="text-xs font-bold flex items-center justify-center gap-2">
                                <Clock size={14} /> Requests usually approved within 24 hours
                            </p>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default CourseRequestsStudent;
