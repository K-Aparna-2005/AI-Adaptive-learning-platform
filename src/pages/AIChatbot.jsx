import React, { useState, useEffect, useRef, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import ReactMarkdown from 'react-markdown';
import {
    Send,
    Bot,
    User as UserIcon,
    Sparkles,
    RotateCcw,
    MessageSquare,
    Terminal,
    Code2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const AIChatbot = () => {
    console.log("AIChatbot Rendering Started");
    const { user } = useContext(AuthContext);
    console.log("Current User in AIChatbot:", user);
    const [messages, setMessages] = useState([
        {
            id: 1,
            text: `Hi ${user?.name || 'Student'}! 👋 I'm your AI Smart Tutor. How can I assist your learning journey today?`,
            sender: 'ai',
            timestamp: new Date()
        }
    ]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const scrollRef = useRef(null);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() || isTyping) return;

        const userMsg = {
            id: Date.now(),
            text: input,
            model: 'models/gemini-2.0-flash',
            sender: 'user',
            timestamp: new Date()
        };

        const currentHistory = [...messages];
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setIsTyping(true);

        try {
            const storedUser = localStorage.getItem('olms_user');
            const modelName = 'models/gemini-2.0-flash';
            const token = storedUser ? JSON.parse(storedUser).token : '';

            const response = await axios.post('http://localhost:5000/api/ai/chat',
                { message: input, history: currentHistory, model: modelName },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            const aiMsg = {
                id: Date.now() + 1,
                text: response.data.response,
                sender: 'ai',
                timestamp: new Date()
            };

            setMessages(prev => [...prev, aiMsg]);
        } catch (err) {
            console.error("AI Chat Page Error:", err);
            let errorMsg = err.response?.data?.response || "I'm having a bit of trouble connecting to my brain. Please try again in a moment!";
            if (err.response?.status === 429 && !err.response?.data?.response) {
                errorMsg = "I'm processing too many requests right now! Please wait a minute and try again. ⏳";
            }
            
            setMessages(prev => [...prev, {
                id: Date.now() + 1,
                text: errorMsg,
                sender: 'ai',
                timestamp: new Date(),
                isError: true
            }]);
        } finally {
            setIsTyping(false);
        }
    };

    const clearChat = () => {
        setMessages([{
            id: Date.now(),
            text: `Conversation restarted. How else can I help you, ${user?.name}?`,
            sender: 'ai',
            timestamp: new Date()
        }]);
    };

    return (
        <div className="max-w-4xl mx-auto h-[calc(100vh-12rem)] flex flex-col bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden relative">
            {/* Chat Header */}
            <div className="px-8 py-6 bg-slate-950 text-white flex items-center justify-between border-b border-white/5">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-500/20">
                        <Bot size={24} />
                    </div>
                    <div>
                        <h2 className="text-lg font-black tracking-tight">AI Smart Tutor</h2>
                        <div className="flex items-center gap-2">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Online & Ready</span>
                        </div>
                    </div>
                </div>
                <button
                    onClick={clearChat}
                    className="p-2.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl transition-all"
                    title="Clear Conversation"
                >
                    <RotateCcw size={20} />
                </button>
            </div>

            {/* Background Decoration */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-50">
                <div className="absolute top-1/4 -left-20 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 -right-20 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl" />
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar relative z-10">
                {messages.map((msg) => (
                    <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                        <div className={`flex gap-4 max-w-[85%] ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                            <div className={`w-10 h-10 rounded-2xl shrink-0 flex items-center justify-center shadow-lg ${msg.sender === 'ai'
                                ? 'bg-slate-950 text-blue-400 border border-white/10'
                                : 'bg-blue-600 text-white'
                                }`}>
                                {msg.sender === 'ai' ? <Sparkles size={18} /> : <UserIcon size={18} />}
                            </div>
                            <div className="space-y-1">
                                <div className={`px-6 py-4 rounded-[1.5rem] font-medium leading-relaxed shadow-sm ${msg.sender === 'ai'
                                    ? 'bg-slate-50 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200 border border-slate-100 dark:border-slate-700 rounded-tl-none'
                                    : 'bg-blue-600 text-white rounded-tr-none'
                                    } ${msg.isError ? 'border-red-500/50 text-red-500' : ''}`}>
                                    {msg.sender === 'ai' ? (
                                        <div className="prose dark:prose-invert prose-sm max-w-none">
                                            {msg.text ? (
                                                <ReactMarkdown>
                                                    {msg.text}
                                                </ReactMarkdown>
                                            ) : (
                                                <span className="text-slate-400 italic">Thinking...</span>
                                            )}
                                        </div>
                                    ) : (
                                        msg.text
                                    )}
                                </div>
                                <p className={`text-[10px] font-bold text-slate-400 uppercase tracking-widest ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                            </div>
                        </div>
                    </motion.div>
                ))}

                {isTyping && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex justify-start">
                        <div className="flex gap-4 items-center bg-slate-50 dark:bg-slate-800/30 px-6 py-4 rounded-[1.5rem] rounded-tl-none border border-slate-100 dark:border-slate-800 shadow-sm">
                            <div className="flex gap-1">
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce" />
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                                <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                            </div>
                            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Tutor is thinking</span>
                        </div>
                    </motion.div>
                )}
                <div ref={scrollRef} />
            </div>

            {/* Input Area */}
            <div className="p-8 bg-slate-50/50 dark:bg-slate-900/50 border-t border-slate-100 dark:border-slate-800 relative z-20">
                <form onSubmit={handleSend} className="relative group">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask me about a course, a topic, or your progress..."
                        className="w-full bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl px-6 py-4 pr-16 text-slate-900 dark:text-white font-bold focus:border-blue-600 dark:focus:border-blue-500 transition-all outline-none shadow-inner"
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || isTyping}
                        className={`absolute right-3 top-1/2 -translate-y-1/2 p-3 rounded-xl transition-all ${input.trim() && !isTyping
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 hover:scale-105 active:scale-95'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                            }`}
                    >
                        <Send size={20} />
                    </button>
                </form>
                <div className="mt-4 flex flex-wrap gap-2">
                    {['Explain Pointers', 'Java OOP', 'Certificate Status'].map(tag => (
                        <button
                            key={tag}
                            onClick={() => setInput(tag)}
                            className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest hover:border-blue-400 transition-all"
                        >
                            {tag}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default AIChatbot;
