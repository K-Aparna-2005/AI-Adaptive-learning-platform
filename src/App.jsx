import React, { useContext, useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CourseDetail from './pages/CourseDetail';
import LessonViewer from './pages/LessonViewer';
import QuizRunner from './pages/QuizRunner';
import AdminDashboard from './pages/AdminDashboard';
import AIChatbot from './pages/AIChatbot';
import CourseBrowser from './pages/CourseBrowser';
import MyCourses from './pages/MyCourses';
import Certificates from './pages/Certificates';
import CourseRequestsStudent from './pages/CourseRequestsStudent';
import Sidebar from './components/Sidebar';
import AIFloatingBubble from './components/AIFloatingBubble';
import NotificationCenter from './components/NotificationCenter';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from './context/ThemeContext';

const Layout = ({ children }) => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { isDarkMode, toggleTheme } = useTheme();

  const isAuthPage = ['/login', '/register', '/'].includes(location.pathname);
  const showSidebar = user && !isAuthPage;

  return (
    <div className={`min-h-screen bg-gray-50 dark:bg-slate-950 flex transition-colors duration-300 ${isDarkMode ? 'dark' : ''}`}>
      {showSidebar && (
        <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      )}

      <div className={`flex-grow flex flex-col min-h-screen transition-all duration-300 ${showSidebar
        ? (sidebarOpen ? 'lg:ml-[260px]' : 'lg:ml-[80px]')
        : ''
        }`}>
        {/* Top Navbar */}
        {!isAuthPage && (
          <header className="h-16 flex items-center justify-end px-8 sticky top-0 z-40 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xl border-b border-gray-100 dark:border-slate-800 gap-4">
            <NotificationCenter />
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 shadow-sm border border-gray-100 dark:border-slate-700 hover:scale-110 active:scale-95 transition-all"
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
          </header>
        )}

        <main className={`flex-grow ${!isAuthPage ? 'p-6 md:p-10' : ''}`}>
          {children}
        </main>

        {showSidebar && <AIFloatingBubble model="gemini-1.5-flash" />}
      </div>
    </div>
  );
};

const ProtectedRoute = ({ children, adminOnly = false, rejectAdmin = false }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
    </div>
  );

  if (!user) return <Navigate to="/login" />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" />;
  if (rejectAdmin && user.role === 'admin') return <Navigate to="/admin" />;

  return children;
};

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/dashboard" element={<ProtectedRoute rejectAdmin><Dashboard /></ProtectedRoute>} />
        <Route path="/courses" element={<ProtectedRoute><CourseBrowser /></ProtectedRoute>} />
        <Route path="/course/:id" element={<ProtectedRoute><CourseDetail /></ProtectedRoute>} />
        <Route path="/course/:courseId/lesson/:lessonIndex" element={<ProtectedRoute><LessonViewer /></ProtectedRoute>} />
        <Route path="/course/:courseId/quiz/:lessonIndex" element={<ProtectedRoute><QuizRunner /></ProtectedRoute>} />

        <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />

        <Route path="/my-courses" element={<ProtectedRoute><MyCourses /></ProtectedRoute>} />
        <Route path="/certificates" element={<ProtectedRoute><Certificates /></ProtectedRoute>} />
        <Route path="/course-requests" element={<ProtectedRoute><CourseRequestsStudent /></ProtectedRoute>} />
        <Route path="/ai-assistant" element={<ProtectedRoute><AIChatbot /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><div className="p-12 text-center text-slate-400 font-bold text-2xl">Settings Panel is coming soon! ⚙️</div></ProtectedRoute>} />
      </Routes>
    </Layout>
  );
}

export default App;
