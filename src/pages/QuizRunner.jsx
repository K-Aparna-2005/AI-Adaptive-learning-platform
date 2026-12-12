import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import useRestrictCopyPaste from '../hooks/useRestrictCopyPaste';
import { AuthContext } from '../context/AuthContext';
import { ShieldAlert, CheckCircle, FileText, ArrowRight } from 'lucide-react';

const QuizRunner = () => {
    // Prevent cheating across the entire component
    useRestrictCopyPaste(true);

    const { courseId, lessonIndex } = useParams();
    const navigate = useNavigate();
    const { user, updateContextUser } = useContext(AuthContext);

    const [quiz, setQuiz] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(true);
    const [answers, setAnswers] = useState([]);
    const [confidences, setConfidences] = useState([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);

    useEffect(() => {
        const fetchQuiz = async () => {
            setLoading(true);
            setError(null);
            try {
                const storedUser = localStorage.getItem('olms_user');
                if (!storedUser) return;

                const token = JSON.parse(storedUser).token;
                const config = { headers: { Authorization: `Bearer ${token}` } };
                const res = await axios.get(`http://localhost:5000/api/quizzes/${courseId}/${lessonIndex}`, config);
                setQuiz(res.data);
                setAnswers(new Array(res.data.questions.length).fill(-1));
                setConfidences(new Array(res.data.questions.length).fill(null));
            } catch (err) {
                console.error(err);
                setError(err.response?.data?.message || "Failed to load quiz. The AI might be busy, please try refreshing.");
            } finally {
                setLoading(false);
            }
        };
        if (user) fetchQuiz();
    }, [courseId, lessonIndex, user]);

    const handleOptionSelect = (qIndex, optionIndex) => {
        const newAnswers = [...answers];
        newAnswers[qIndex] = optionIndex;
        setAnswers(newAnswers);
    };

    const handleConfidenceSelect = (qIndex, level) => {
        const newConfidences = [...confidences];
        newConfidences[qIndex] = level;
        setConfidences(newConfidences);
    };

    const nextQuestion = () => {
        if (currentQuestionIndex < quiz.questions.length - 1) {
            setCurrentQuestionIndex(currentQuestionIndex + 1);
            window.scrollTo(0, 0);
        }
    };

    const prevQuestion = () => {
        if (currentQuestionIndex > 0) {
            setCurrentQuestionIndex(currentQuestionIndex - 1);
            window.scrollTo(0, 0);
        }
    };

    const handleSubmit = async () => {
        if (answers.includes(-1) || confidences.includes(null)) {
            alert("Please answer all questions and select your confidence level for each before submitting.");
            return;
        }

        try {
            setSubmitting(true);
            const token = JSON.parse(localStorage.getItem('olms_user')).token;
            const config = { headers: { Authorization: `Bearer ${token}` } };

            const res = await axios.post(`http://localhost:5000/api/quizzes/submit/${quiz._id}`, { answers, confidenceLevels: confidences }, config);
            setResult(res.data);
            
            if (res.data.passed && updateContextUser) {
                const newCompleted = user.completedLessons ? [...user.completedLessons] : [];
                if (!newCompleted.some(cl => cl.courseId === quiz.courseId && cl.lessonIndex === quiz.lessonIndex)) {
                     newCompleted.push({ courseId: quiz.courseId, lessonIndex: quiz.lessonIndex });
                     updateContextUser({ completedLessons: newCompleted });
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-6">
            <div className="relative">
                <div className="w-20 h-20 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center font-black text-blue-600">AI</div>
            </div>
            <div className="text-center">
                <h2 className="text-xl font-black text-gray-900 dark:text-white mb-2 uppercase tracking-tight">Designing your assessment</h2>
                <p className="text-gray-500 dark:text-gray-400 font-medium">Please wait while our AI tutor prepares 10 high-quality questions for you...</p>
            </div>
        </div>
    );

    if (error || !quiz) return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center max-w-md mx-auto">
            <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-3xl border border-red-100 dark:border-red-800 mb-6">
                <ShieldAlert size={64} className="text-red-500 mx-auto mb-4" />
                <h2 className="text-2xl font-black text-red-900 dark:text-red-100 mb-2">Quiz Load Failed</h2>
                <p className="text-red-700/70 dark:text-red-300/70 font-medium leading-relaxed">
                    {error || "The assessment is currently unavailable. This usually happens when the AI is processing too many requests."}
                </p>
            </div>
            <button 
                onClick={() => window.location.reload()}
                className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black rounded-2xl shadow-xl hover:scale-[1.02] transition-all uppercase tracking-widest text-sm"
            >
                Retry Generation
            </button>
        </div>
    );

    if (result) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-12">
                <div className={`p-8 rounded-2xl shadow-xl text-center border-t-8 ${result.passed ? 'bg-green-50 dark:bg-green-900/10 border-green-500' : 'bg-red-50 dark:bg-red-900/10 border-red-500'}`}>
                    <div className="w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-6 shadow-sm bg-white dark:bg-gray-800">
                        {result.passed
                            ? <CheckCircle size={40} className="text-green-500" />
                            : <ShieldAlert size={40} className="text-red-500" />
                        }
                    </div>

                    <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-2">
                        {result.passed ? 'Lesson Completed! 🎉' : 'Keep Trying!'}
                    </h2>
                    <p className="text-lg text-gray-600 dark:text-gray-300 mb-6 font-medium">
                        You scored {result.score.toFixed(0)}%
                    </p>

                    <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm mb-8 inline-block text-left w-full max-w-md mx-auto">
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-gray-500 dark:text-gray-400">Correct Answers:</span>
                            <span className="font-bold text-gray-900 dark:text-white">{result.correctCount} / {result.totalQuestions}</span>
                        </div>
                        <div className="flex justify-between items-center">
                            <span className="text-gray-500 dark:text-gray-400">Passing Score:</span>
                            <span className="font-bold text-gray-900 dark:text-white">60%</span>
                        </div>
                        <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 text-sm italic text-gray-500 text-center">
                            An email has been sent with your results.
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        {result.passed && result.certificateUrl && (
                            <a
                                href={`http://localhost:5000${result.certificateUrl}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center justify-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg shadow-md transition-all"
                            >
                                <FileText size={20} /> View Certificate
                            </a>
                        )}

                        {result.passed ? (
                            result.hasNextLesson ? (
                                <button
                                    onClick={() => {
                                        const nextIdx = parseInt(lessonIndex) + 1;
                                        navigate(`/course/${courseId}/lesson/${nextIdx}`);
                                    }}
                                    className="flex items-center justify-center gap-2 px-8 py-4 bg-green-600 hover:bg-green-700 text-white font-black text-lg rounded-xl shadow-lg transition-all w-full max-w-sm mx-auto"
                                >
                                    Proceed to Next Lesson <ArrowRight size={24} />
                                </button>
                            ) : (
                                <Link
                                    to={`/course/${courseId}`}
                                    className="flex items-center justify-center gap-2 px-8 py-4 bg-purple-600 hover:bg-purple-700 text-white font-black text-lg rounded-xl shadow-lg transition-all w-full max-w-sm mx-auto"
                                >
                                    Course Completed! Overview
                                </Link>
                            )
                        ) : (
                            <button
                                onClick={() => window.location.reload()}
                                className="flex items-center justify-center gap-2 px-8 py-4 bg-gray-600 hover:bg-gray-700 text-white font-black text-lg rounded-xl shadow-lg transition-all w-full max-w-sm mx-auto"
                            >
                                Retake Assessment
                            </button>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    const currentQ = quiz.questions[currentQuestionIndex];
    const isLastQuestion = currentQuestionIndex === quiz.questions.length - 1;

    return (
        <div className="max-w-4xl mx-auto px-4 py-8 no-select">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between bg-blue-50 dark:bg-blue-900/20 p-6 rounded-2xl border border-blue-100 dark:border-blue-800 gap-4">
                <div className="flex items-center gap-4">
                    <div className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border shadow-sm ${
                        quiz.difficulty === 'hard' ? 'bg-red-500 text-white border-red-400' :
                        quiz.difficulty === 'easy' ? 'bg-green-500 text-white border-green-400' :
                        'bg-blue-600 text-white border-blue-500'
                    }`}>
                        {quiz.difficulty || 'medium'}
                    </div>
                    <div>
                        <h1 className="text-2xl font-black text-blue-900 dark:text-blue-100 tracking-tight">Question {currentQuestionIndex + 1} of {quiz.questions.length}</h1>
                        <p className="text-sm text-blue-700/70 dark:text-blue-300/70 font-medium">Progress: {Math.round(((currentQuestionIndex + 1) / quiz.questions.length) * 100)}%</p>
                    </div>
                </div>
                <div className="flex items-center text-red-500 bg-red-100/50 dark:bg-red-900/30 px-4 py-2 rounded-xl text-xs font-black border border-red-200 dark:border-red-800 uppercase tracking-wider shadow-sm">
                    <ShieldAlert size={16} className="mr-2" /> Anti-Cheat Active
                </div>
            </div>

            {/* Question Card */}
            <div className="bg-white dark:bg-gray-800 p-8 md:p-12 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-700 relative overflow-hidden transition-all duration-500">
                <div className="absolute top-0 left-0 w-full h-2 bg-gray-100 dark:bg-gray-700">
                    <div 
                        className="h-full bg-blue-600 transition-all duration-500" 
                        style={{ width: `${((currentQuestionIndex + 1) / quiz.questions.length) * 100}%` }}
                    ></div>
                </div>

                <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white mb-8 leading-tight">
                    {currentQ.question}
                </h3>

                <div className="space-y-4">
                    {currentQ.options.map((opt, oIndex) => (
                        <label
                            key={oIndex}
                            className={`group flex items-center p-5 border-2 rounded-2xl cursor-pointer transition-all duration-300 ${answers[currentQuestionIndex] === oIndex
                                ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-lg shadow-blue-500/10'
                                : 'border-gray-100 dark:border-gray-700 hover:border-blue-200 hover:bg-gray-50 dark:hover:bg-gray-800'
                                }`}
                        >
                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mr-4 transition-all ${
                                answers[currentQuestionIndex] === oIndex ? 'border-blue-500 bg-blue-500' : 'border-gray-300'
                            }`}>
                                {answers[currentQuestionIndex] === oIndex && <div className="w-2 h-2 bg-white rounded-full"></div>}
                            </div>
                            <input
                                type="radio"
                                name={`question-${currentQuestionIndex}`}
                                className="hidden"
                                checked={answers[currentQuestionIndex] === oIndex}
                                onChange={() => handleOptionSelect(currentQuestionIndex, oIndex)}
                            />
                            <span className={`text-lg transition-all ${
                                answers[currentQuestionIndex] === oIndex ? 'font-bold text-blue-900 dark:text-blue-100' : 'text-gray-600 dark:text-gray-300'
                            }`}>{opt}</span>
                        </label>
                    ))}
                </div>

                <div className="mt-10 pt-10 border-t border-gray-100 dark:border-gray-700">
                    <p className="text-sm font-black text-gray-400 uppercase tracking-widest mb-4">Self-Assessment Confidence</p>
                    <div className="flex gap-4">
                        {['Low', 'Medium', 'High'].map(level => (
                            <button
                                key={level}
                                onClick={() => handleConfidenceSelect(currentQuestionIndex, level)}
                                className={`flex-1 py-4 px-6 rounded-2xl font-black text-sm transition-all border-2 ${
                                    confidences[currentQuestionIndex] === level
                                        ? level === 'Low' ? 'bg-red-500 text-white border-red-500 shadow-xl shadow-red-500/30'
                                        : level === 'Medium' ? 'bg-amber-500 text-white border-amber-500 shadow-xl shadow-amber-500/30'
                                        : 'bg-emerald-500 text-white border-emerald-500 shadow-xl shadow-emerald-500/30'
                                        : 'bg-transparent text-gray-400 border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                                }`}
                            >
                                {level}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-12 flex items-center justify-between gap-6">
                <button
                    onClick={prevQuestion}
                    disabled={currentQuestionIndex === 0}
                    className="px-8 py-4 text-gray-400 font-bold hover:text-gray-900 dark:hover:text-white transition-all disabled:opacity-0"
                >
                    Previous
                </button>

                {!isLastQuestion ? (
                    <button
                        onClick={nextQuestion}
                        className="flex items-center gap-3 px-10 py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-black rounded-2xl shadow-2xl hover:scale-105 active:scale-95 transition-all"
                    >
                        Next Question <ArrowRight size={20} />
                    </button>
                ) : (
                    <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex items-center gap-3 px-10 py-5 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
                    >
                        {submitting ? 'Authenticating...' : 'Finish Assessment'}
                        {!submitting && <CheckCircle size={20} />}
                    </button>
                )}
            </div>
        </div>
    );
};

export default QuizRunner;
