import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import usePageVisibility from '../hooks/usePageVisibility';
import { AuthContext } from '../context/AuthContext';
import { CheckCircle, AlertCircle, ShieldAlert, RefreshCcw, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const LessonViewer = () => {
    const { courseId, lessonIndex } = useParams();
    const navigate = useNavigate();
    const { user } = useContext(AuthContext);
    const isVisible = usePageVisibility();

    const [course, setCourse] = useState(null);
    const [lesson, setLesson] = useState(null);
    const [loading, setLoading] = useState(true);
    const [videoEnded, setVideoEnded] = useState(false);
    const [playerError, setPlayerError] = useState(null);
    const [useFallback, setUseFallback] = useState(false);

    const ytPlayerInstance = useRef(null);
    const distractionLogged = useRef(false);

    useEffect(() => {
        const fetchCourse = async () => {
            setLoading(true);
            setPlayerError(null);
            try {
                const storedUser = localStorage.getItem('olms_user');
                if (!storedUser) {
                    navigate('/login');
                    return;
                }
                const token = JSON.parse(storedUser).token;
                const config = { headers: { Authorization: `Bearer ${token}` } };
                const res = await axios.get(`http://localhost:5000/api/courses/${courseId}`, config);

                setCourse(res.data);
                const idx = parseInt(lessonIndex);
                if (res.data.lessons && res.data.lessons[idx]) {
                    setLesson(res.data.lessons[idx]);
                } else {
                    navigate('/dashboard');
                }
            } catch (err) {
                console.error("Fetch Error:", err);
                setPlayerError("Failed to load course details. Please check your connection.");
            } finally {
                setLoading(false);
            }
        };
        if (user) fetchCourse();
    }, [courseId, lessonIndex, user, navigate]);

    useEffect(() => {
        // Only load YT API if we have a lesson and youtubeId
        if (!lesson || !lesson.youtubeId) return;

        // Robust ID extraction
        let cleanYoutubeId = lesson.youtubeId.trim();
        if (cleanYoutubeId.includes('v=')) {
            cleanYoutubeId = cleanYoutubeId.split('v=')[1].split('&')[0];
        } else if (cleanYoutubeId.includes('youtu.be/')) {
            cleanYoutubeId = cleanYoutubeId.split('youtu.be/')[1].split('?')[0];
        } else {
            cleanYoutubeId = cleanYoutubeId.split('/').pop().split('?')[0];
        }

        // Ensure the global YT API callback is defined
        window.onYouTubeIframeAPIReady = () => {
            if (ytPlayerInstance.current) return; // Prevent duplicate players

            ytPlayerInstance.current = new window.YT.Player('youtube-player', {
                videoId: cleanYoutubeId,
                playerVars: {
                    autoplay: 1,
                    modestbranding: 1,
                    rel: 0,
                    showinfo: 0,
                    iv_load_policy: 3,
                    cc_load_policy: 0,
                    origin: window.location.origin
                },
                events: {
                    onStateChange: (event) => {
                        // YT.PlayerState.ENDED === 0
                        if (event.data === (window.YT ? window.YT.PlayerState.ENDED : 0)) {
                            console.log("Video officially ended.");
                            setVideoEnded(true);
                        }
                    },
                    onError: (e) => {
                        console.error("YT Player Error:", e);
                        setPlayerError("Video playback error. Refresh to try again.");
                        setUseFallback(true);
                    }
                }
            });
        };

        // Load the IFrame Player API code asynchronously
        if (!window.YT) {
            const tag = document.createElement('script');
            tag.src = "https://www.youtube.com/iframe_api";
            tag.id = "youtube-api-script";
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        } else if (window.YT && window.YT.Player) {
            // If already loaded from a previous mount
            window.onYouTubeIframeAPIReady();
        }

        return () => {
            if (ytPlayerInstance.current) {
                ytPlayerInstance.current.destroy();
                ytPlayerInstance.current = null;
            }
        };
    }, [lesson]);

    useEffect(() => {
        // Focus Shield Logic
        const recordDistraction = async () => {
            try {
                const storedUser = localStorage.getItem('olms_user');
                if (!storedUser) return;
                const token = JSON.parse(storedUser).token;
                await axios.post('http://localhost:5000/api/stats/record-distraction', {}, {
                    headers: { Authorization: `Bearer ${token}` }
                });
            } catch (err) {
                console.error("Error recording distraction:", err);
            }
        };

        if (!isVisible && !videoEnded) {
            // Pause video
            if (ytPlayerInstance.current && typeof ytPlayerInstance.current.pauseVideo === 'function') {
                ytPlayerInstance.current.pauseVideo();
            }
            // Log distraction once per absence
            if (!distractionLogged.current) {
                distractionLogged.current = true;
                recordDistraction();
            }
        } else if (isVisible) {
            // Reset flag when they come back
            distractionLogged.current = false;
        }
    }, [isVisible, videoEnded]);

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
            <div className="flex flex-col items-center gap-4">
                <RefreshCcw className="w-8 h-8 text-blue-500 animate-spin" />
                <p className="text-slate-500 font-medium">Loading your lesson...</p>
            </div>
        </div>
    );

    if (!lesson) return <div className="p-8 text-center text-red-500">Lesson data corrupted or missing.</div>;

    if (!lesson) return <div className="p-8 text-center text-red-500">Lesson data corrupted or missing.</div>;

    return (
        <div className="max-w-5xl mx-auto px-4 py-8 relative min-h-screen">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <Link to={`/course/${course._id}`} className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-bold mb-4 px-3 py-1 bg-blue-50 dark:bg-blue-900/30 rounded-full transition-all">
                        &larr; {course.title}
                    </Link>
                    <h1 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                        {parseInt(lessonIndex) + 1}. {lesson.title}
                    </h1>
                </div>
                <div className="hidden md:block">
                    <div className={`px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all ${isVisible ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200 animate-pulse'}`}>
                        {isVisible ? '● Focus Active' : '○ Tab Hidden (Paused)'}
                    </div>
                </div>
            </div>

            <div className="bg-slate-900 rounded-[2rem] overflow-hidden shadow-2xl aspect-video relative group border-4 border-white dark:border-slate-800 ring-1 ring-slate-200 dark:ring-slate-700">
                <AnimatePresence>
                    {!isVisible && !useFallback && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-slate-900/95 z-50 flex flex-col items-center justify-center text-white p-8 text-center backdrop-blur-xl"
                        >
                            <motion.div
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                className="bg-slate-800/80 p-10 rounded-[2.5rem] border border-white/10 shadow-3xl max-w-md"
                            >
                                <ShieldAlert size={80} className="text-red-500 mb-6 mx-auto animate-pulse" />
                                <h2 className="text-3xl font-black mb-4 tracking-tight text-red-100">Focus Shield Alert !</h2>
                                <p className="text-red-200/80 text-lg leading-relaxed mb-4">
                                    Learning requires focus. We noticed you switched away! Data shows multitasking drops retention by 40%.
                                </p>
                                <p className="text-xs font-black uppercase tracking-widest text-red-400 bg-red-500/10 px-4 py-2 rounded-xl inline-block">Focus Score Decreased</p>
                            </motion.div>
                        </motion.div>
                    )}

                    {(playerError || !lesson?.youtubeId) && !useFallback && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="absolute inset-0 bg-slate-900/98 z-[60] flex flex-col items-center justify-center text-white p-10 text-center backdrop-blur-xl"
                        >
                            <ShieldAlert size={64} className="text-red-500 mb-6 font-black animate-pulse" />
                            <h2 className="text-3xl font-black mb-3 italic">Playback Blocked</h2>
                            <p className="text-slate-400 mb-8 max-w-sm font-medium leading-relaxed">
                                {playerError || (!lesson?.youtubeId && "Access Denied: We couldn't verify your enrollment for this video.") || "The high-quality player is being blocked by your browser or network."}
                            </p>
                            <div className="flex flex-col gap-4 w-full max-w-xs">
                                <button
                                    onClick={() => setUseFallback(true)}
                                    className="px-10 py-5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black transition-all shadow-xl hover:shadow-blue-500/30 active:scale-95 text-xs uppercase tracking-widest"
                                >
                                    Force-Load Embed Bypass
                                </button>

                                <a
                                    href={`https://www.youtube.com/watch?v=${lesson.youtubeId?.trim()}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-10 py-5 bg-white/5 hover:bg-white/10 text-white border border-white/20 rounded-2xl font-black transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2"
                                >
                                    <ArrowRight size={16} /> Open in YouTube (Direct)
                                </a>

                                <button
                                    onClick={() => window.location.reload()}
                                    className="text-slate-500 hover:text-white text-[10px] font-black uppercase tracking-widest transition-colors mt-4 underline underline-offset-4"
                                >
                                    Refresh Learning Stream
                                </button>

                                <button
                                    onClick={() => setVideoEnded(true)}
                                    className="text-slate-600 hover:text-red-400 text-[10px] font-black uppercase tracking-widest transition-colors mt-2"
                                >
                                    Report Player Issue & Skip
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="w-full h-full relative z-10 bg-black" key={`${lesson._id}-${lesson.youtubeId}`}>
                    {/* Visual Debug Label (Temporary) */}
                    <div className="hidden absolute top-4 left-4 z-50 bg-black/60 backdrop-blur-md px-3 py-1 rounded text-[10px] font-mono text-blue-400 border border-blue-500/30">
                        DEBUG: RAW_ID=[{lesson.youtubeId}] ENROLLED=[{course?.lessons?.[parseInt(lessonIndex)]?.youtubeId ? 'YES' : 'NO'}]
                    </div>

                    {useFallback ? (
                        <iframe
                            src={`https://www.youtube.com/embed/${lesson.youtubeId?.trim().includes('v=') ? lesson.youtubeId.split('v=')[1].split('&')[0] : lesson.youtubeId?.trim().split('/').pop().split('?')[0]}?autoplay=1&rel=0&modestbranding=1&origin=${window.location.origin}`}
                            title={lesson.title}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            onLoad={() => {
                                console.log("Iframe loaded for extracted ID (Fallback)");
                            }}
                        ></iframe>
                    ) : (
                        <div id="youtube-player" className="w-full h-full border-0 pointer-events-auto"></div>
                    )}
                </div>
            </div>

            {/* Reverse Learning / Final Output */}
            <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="mt-10 bg-white dark:bg-slate-800 p-8 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-xl flex flex-col gap-6"
            >
                <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                    <div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
                            {videoEnded ? "Lesson Completed! 🎓" : "Learning in Progress"}
                        </h3>
                        <p className="text-slate-500 dark:text-slate-400 max-w-md font-medium">
                            {videoEnded
                                ? "Great work! You have finished the video content. You can now take the final assessment."
                                : "Complete the mandatory viewing to unlock the assessment."}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 w-full lg:w-auto">
                        <button
                            onClick={() => navigate(`/course/${courseId}/quiz/${lessonIndex}`)}
                            disabled={!videoEnded}
                            className={`group w-full lg:w-48 flex items-center justify-center gap-3 px-6 py-4 rounded-2xl font-black text-sm transition-all shadow-lg ${videoEnded
                                ? 'bg-blue-600 hover:bg-blue-500 text-white hover:shadow-blue-500/30'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-400 cursor-not-allowed opacity-50'
                                }`}
                        >
                            <CheckCircle size={20} className={videoEnded ? "text-white" : "text-slate-400"} />
                            Final Assessment
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default LessonViewer;
