import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { PlayCircle, Award, Check } from 'lucide-react';

const CourseDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user, updateContextUser } = useContext(AuthContext);
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [enrolling, setEnrolling] = useState(false);

    useEffect(() => {
        const fetchCourse = async () => {
            try {
                const token = localStorage.getItem('olms_user') ? JSON.parse(localStorage.getItem('olms_user')).token : '';
                const config = { headers: { Authorization: `Bearer ${token}` } };
                const res = await axios.get(`http://localhost:5000/api/courses/${id}`, config);
                setCourse(res.data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        if (user) fetchCourse();
    }, [id, user]);

    const handleEnroll = async () => {
        try {
            setEnrolling(true);
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const config = { headers: { Authorization: `Bearer ${token}` } };
            const res = await axios.post(`http://localhost:5000/api/courses/enroll/${id}`, {}, config);
            updateContextUser({ enrolledCourses: res.data.enrolledCourses });

            // refetch course to get video IDs
            const courseRes = await axios.get(`http://localhost:5000/api/courses/${id}`, config);
            setCourse(courseRes.data);
        } catch (err) {
            console.error(err);
        } finally {
            setEnrolling(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading course...</div>;
    if (!course) return <div className="p-8 text-center text-red-500">Course not found.</div>;

    const isEnrolled = user.enrolledCourses.some(id => id.toString() === course._id.toString());

    return (
        <div className="max-w-4xl mx-auto px-4 py-8">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
                <div className="h-64 relative bg-gray-200 flex items-center justify-center">
                    <img
                        src={course.imageUrl}
                        alt={course.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                            const src = e.target.src;
                            if (src.includes('maxresdefault.jpg')) {
                                e.target.src = src.replace('maxresdefault.jpg', 'hqdefault.jpg');
                            } else if (src.includes('hqdefault.jpg')) {
                                e.target.src = src.replace('hqdefault.jpg', 'sddefault.jpg');
                            } else {
                                e.target.onerror = null;
                                e.target.src = `https://placehold.co/1200x800/2563eb/white?text=${encodeURIComponent(course.title)}`;
                            }
                        }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-gray-900 via-gray-900/40 to-transparent"></div>
                    <div className="absolute bottom-6 left-6 right-6 text-white">
                        <span className="bg-blue-600 text-xs px-3 py-1 rounded-full uppercase tracking-wider font-bold mb-3 inline-block">{course.category}</span>
                        <h1 className="text-3xl md:text-5xl font-extrabold shadow-sm">{course.title}</h1>
                    </div>
                </div>

                <div className="p-6 md:p-8">
                    <p className="text-gray-600 dark:text-gray-300 text-lg mb-8 leading-relaxed">
                        {course.description}
                    </p>

                    {!isEnrolled ? (
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl text-center border border-blue-100 dark:border-blue-800">
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Ready to start learning?</h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">Enroll now to access video lectures and quizzes.</p>
                            <button
                                onClick={handleEnroll}
                                disabled={enrolling}
                                className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-md transition-all disabled:opacity-50"
                            >
                                {enrolling ? 'Enrolling...' : 'Enroll For Free'}
                            </button>
                        </div>
                    ) : (
                        <div>
                            <div className="flex items-center gap-2 mb-6">
                                <Check className="text-green-500" />
                                <span className="font-bold text-gray-900 dark:text-white text-xl">Course Content</span>
                            </div>

                            <div className="space-y-4">
                                {course.lessons.map((lesson, index) => (
                                    <div key={lesson._id} className="flex flex-col sm:flex-row items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-100 dark:border-gray-600 hover:border-blue-300 transition-colors">
                                        <div className="flex items-center gap-4 mb-4 sm:mb-0 w-full sm:w-auto">
                                            <div className="bg-blue-100 dark:bg-blue-900/50 p-3 rounded-full text-blue-600 dark:text-blue-400">
                                                <PlayCircle size={24} />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900 dark:text-white text-lg flex items-center gap-2">
                                                    Lesson {index + 1}: {lesson.title}
                                                    {user.completedLessons?.some(cl => cl.courseId === course._id && cl.lessonIndex === index) && (
                                                        <Check className="text-white bg-green-500 rounded-full p-1" size={20} title="Lesson Completed" />
                                                    )}
                                                </h4>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">Includes final quiz</p>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => navigate(`/course/${course._id}/lesson/${index}`)}
                                            className="w-full sm:w-auto px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-md shadow-sm transition-colors text-sm"
                                        >
                                            Watch Video
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default CourseDetail;
