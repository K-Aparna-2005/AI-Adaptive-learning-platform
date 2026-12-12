import React, { useState, useEffect, useRef, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import {
    Bot,
    X,
    Send,
    MessageSquare,
    Sparkles,
    Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const AIFloatingBubble = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const chatRef = useRef(null);

    useEffect(() => {
        if (isOpen && messages.length === 0) {
            setMessages([{
                id: 1,
                text: `Hi ${user?.name}! I'm your quick AI Tutor. How can I help?`,
                sender: 'ai'
            }]);
        }
    }, [isOpen, messages.length, user]);

    useEffect(() => {
        chatRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!input.trim() || isTyping) return;

        const userMsg = { id: Date.now(), text: input, sender: 'user' };
        setMessages(prev => [...prev, userMsg]);
        const userQuery = input;
        setInput('');
        setIsTyping(true);

        try {
            const storedUser = localStorage.getItem('olms_user');
            const token = storedUser ? JSON.parse(storedUser).token : '';
            const response = await axios.post('http://localhost:5000/api/ai/chat',
                { message: userQuery, history: messages },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            setMessages(prev => [...prev, { id: Date.now() + 1, text: response.data.response, sender: 'ai' }]);
        } catch (err) {
            console.error("AI Bubble Error:", err);
            let errorMsg = "I'm having trouble connecting. Please try again.";
            if (err.response?.status === 429) {
                errorMsg = "I'm a bit overwhelmed right now (Rate Limit)! Please try again in 60 seconds.";
            } else if (err.response?.data?.message) {
                errorMsg = err.response.data.message;
            }
            setMessages(prev => [...prev, { id: Date.now() + 1, text: errorMsg, sender: 'ai' }]);
        } finally {
            setIsTyping(false);
        }
    };

    if (!user) return null;

    return (
        <div className="fixed bottom-8 right-8 z-[100]">
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.8, y: 20 }}
                        className="absolute bottom-20 right-0 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-[2rem] shadow-3xl border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col h-[500px]"
                    >
                        {/* Header */}
                        <div className="p-4 bg-slate-950 text-white flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="p-1.5 bg-blue-600 rounded-lg">
                                    <Bot size={18} />
                                </div>
                                <span className="font-black text-sm uppercase tracking-wider">Smart Tutor</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => navigate('/ai-assistant')}
                                    className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all"
                                    title="Full Page View"
                                >
                                    <Maximize2 size={16} />
                                </button>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-all"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* Messages */}
                        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-slate-50/50 dark:bg-slate-900/50">
                            {messages.map(msg => (
                                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm font-medium ${msg.sender === 'user'
                                            ? 'bg-blue-600 text-white rounded-tr-none shadow-lg'
                                            : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-tl-none border border-slate-100 dark:border-slate-700 shadow-sm'
                                        }`}>
                                        {msg.text}
                                    </div>
                                </div>
                            ))}
                            {isTyping && (
                                <div className="flex justify-start">
                                    <div className="bg-white dark:bg-slate-800 px-4 py-3 rounded-2xl animate-pulse flex gap-1">
                                        <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce" />
                                        <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                                        <div className="w-1 h-1 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                                    </div>
                                </div>
                            )}
                            <div ref={chatRef} />
                        </div>

                        {/* Input */}
                        <form onSubmit={handleSend} className="p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                            <div className="relative">
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Ask anything..."
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2 pr-10 text-sm font-bold outline-none focus:border-blue-500 transition-all shadow-inner"
                                />
                                <button
                                    type="submit"
                                    disabled={!input.trim()}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-blue-600 disabled:text-slate-300 transition-colors"
                                >
                                    <Send size={18} />
                                </button>
                            </div>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsOpen(!isOpen)}
                className={`p-4 rounded-full shadow-2xl flex items-center justify-center border transition-all ${isOpen
                        ? 'bg-slate-900 text-white border-slate-800'
                        : 'bg-blue-600 text-white border-blue-500'
                    }`}
            >
                <motion.div animate={{ rotate: isOpen ? 90 : 0 }}>
                    {isOpen ? <X size={28} /> : <Sparkles size={28} />}
                </motion.div>
                {!isOpen && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-black"
                    >
                        1
                    </motion.div>
                )}
            </motion.button>
        </div>
    );
};

export default AIFloatingBubble;
