/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  MessageSquare, 
  BookOpen, 
  Award, 
  Settings, 
  LogOut,
  Search,
  Bell,
  Clock,
  ChevronRight,
  TrendingUp,
  Target
} from 'lucide-react';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { UserProfile } from '../types';

interface DashboardProps {
  user: UserProfile;
}

export default function Dashboard({ user }: DashboardProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState([
    { label: 'Topics Studied', value: '0', icon: <BookOpen size={20} />, color: 'bg-blue-50 text-blue-600' },
    { label: 'Quizzes Taken', value: '0', icon: <Award size={20} />, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'Avg. Accuracy', value: '0%', icon: <TrendingUp size={20} />, color: 'bg-orange-50 text-orange-600' },
    { label: 'Study Hours', value: '0h', icon: <Clock size={20} />, color: 'bg-purple-50 text-purple-600' },
  ]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        // Fetch Quizzes
        const quizzesPath = 'quizzes';
        const q = query(
          collection(db, quizzesPath), 
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(5)
        );
        const quizSnapshot = await getDocs(q);
        const quizData = quizSnapshot.docs.map(doc => ({
          type: 'quiz',
          title: `Quiz: ${doc.data().topic}`,
          time: doc.data().createdAt?.toDate()?.toLocaleDateString() || 'Recently',
          status: `Score: ${doc.data().score}/${doc.data().total}`
        }));

        // Fetch Chats
        const chatsPath = `users/${user.uid}/chats`;
        const chatQ = query(
          collection(db, chatsPath),
          orderBy('timestamp', 'desc'),
          limit(5)
        );
        const chatSnapshot = await getDocs(chatQ);
        const chatData = chatSnapshot.docs
          .filter(doc => doc.data().role === 'user')
          .map(doc => ({
            type: 'chat',
            title: `Doubt: ${doc.data().content.substring(0, 30)}...`,
            time: doc.data().timestamp?.toDate()?.toLocaleDateString() || 'Recently',
            status: 'Completed'
          }));

        setRecentActivity([...quizData, ...chatData].sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 5));

        // Calculate Stats
        const totalQuizzes = quizSnapshot.size;
        const avgAccuracy = quizSnapshot.docs.length > 0 
          ? Math.round(quizSnapshot.docs.reduce((acc, doc) => acc + (doc.data().accuracy || 0), 0) / quizSnapshot.docs.length)
          : 0;

        setStats([
          { label: 'Topics Studied', value: String(chatSnapshot.size), icon: <BookOpen size={20} />, color: 'bg-blue-50 text-blue-600' },
          { label: 'Quizzes Taken', value: String(totalQuizzes), icon: <Award size={20} />, color: 'bg-emerald-50 text-emerald-600' },
          { label: 'Avg. Accuracy', value: `${avgAccuracy}%`, icon: <TrendingUp size={20} />, color: 'bg-orange-50 text-orange-600' },
          { label: 'Study Hours', value: '2h', icon: <Clock size={20} />, color: 'bg-purple-50 text-purple-600' },
        ]);

      } catch (error) {
        console.error("Dashboard Fetch Error:", error);
        // handleFirestoreError(error, OperationType.LIST, 'dashboard');
      }
    }

    fetchDashboardData();
  }, [user.uid]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const recommendedTopics = [
    { title: 'Binary Search Trees', subject: 'Data Structures', difficulty: 'Medium' },
    { title: 'Process Scheduling', subject: 'Operating Systems', difficulty: 'Hard' },
    { title: 'TCP/IP Model', subject: 'Computer Networks', difficulty: 'Easy' },
  ];

  return (
    <div className="flex min-h-screen bg-stone-50">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-stone-200 p-6 flex flex-col hidden md:flex">
        <div className="flex items-center gap-2 mb-10">
          <div className="bg-emerald-600 p-1.5 rounded-lg text-white">
            <LayoutDashboard size={20} />
          </div>
          <span className="font-serif text-xl font-bold">EduBot AI</span>
        </div>

        <nav className="flex-1 space-y-2">
          <Link to="/dashboard" className="flex items-center gap-3 px-4 py-3 bg-emerald-50 text-emerald-700 rounded-xl font-medium">
            <LayoutDashboard size={20} />
            Dashboard
          </Link>
          <Link to="/chat" className="flex items-center gap-3 px-4 py-3 text-stone-600 hover:bg-stone-50 rounded-xl transition-colors">
            <MessageSquare size={20} />
            AI Chatbot
          </Link>
          <Link to="/quiz" className="flex items-center gap-3 px-4 py-3 text-stone-600 hover:bg-stone-50 rounded-xl transition-colors">
            <Award size={20} />
            Quizzes
          </Link>
          <Link to="/notes" className="flex items-center gap-3 px-4 py-3 text-stone-600 hover:bg-stone-50 rounded-xl transition-colors">
            <BookOpen size={20} />
            Study Notes
          </Link>
        </nav>

        <div className="pt-6 border-t border-stone-100 space-y-2">
          <Link to="/settings" className="flex items-center gap-3 px-4 py-3 text-stone-600 hover:bg-stone-50 rounded-xl transition-colors">
            <Settings size={20} />
            Settings
          </Link>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors">
            <LogOut size={20} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold">
              {user.uid === 'guest' ? 'Welcome to EduBot AI!' : `Welcome back, ${user.displayName}!`}
            </h1>
            <p className="text-stone-500">
              {user.uid === 'guest' 
                ? 'Sign in to save your progress and access personalized features.' 
                : "Here's what's happening with your studies today."}
            </p>
          </div>
          <div className="flex items-center gap-4">
            {user.uid === 'guest' && (
              <button 
                onClick={() => navigate('/login')}
                className="hidden sm:block px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-colors"
              >
                Sign In
              </button>
            )}
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={18} />
              <input 
                type="text" 
                placeholder="Search topics..." 
                className="pl-10 pr-4 py-2 bg-white border border-stone-200 rounded-full text-sm focus:ring-2 focus:ring-emerald-500 outline-none w-64"
              />
            </div>
            <button className="p-2 bg-white border border-stone-200 rounded-full text-stone-600 hover:bg-stone-50 transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 font-bold border-2 border-white shadow-sm">
              {user.displayName?.charAt(0) || 'U'}
            </div>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm"
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-xl ${stat.color}`}>
                  {stat.icon}
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">+12%</span>
              </div>
              <p className="text-stone-500 text-sm font-medium">{stat.label}</p>
              <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Activity */}
          <div className="lg:col-span-2 space-y-8">
            {/* Quick Actions */}
            <section>
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Target size={20} className="text-emerald-600" />
                Quick Actions
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <Link to="/chat" className="p-6 bg-stone-900 text-white rounded-2xl hover:bg-stone-800 transition-all group">
                  <MessageSquare className="mb-4 text-emerald-400" />
                  <h3 className="font-bold mb-1">Ask AI Chatbot</h3>
                  <p className="text-stone-400 text-sm">Get instant help with any subject or topic.</p>
                  <ChevronRight className="mt-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link to="/quiz" className="p-6 bg-white border border-stone-200 rounded-2xl hover:border-emerald-500 transition-all group">
                  <Award className="mb-4 text-emerald-600" />
                  <h3 className="font-bold mb-1">Take a Quiz</h3>
                  <p className="text-stone-500 text-sm">Test your knowledge with personalized questions.</p>
                  <ChevronRight className="mt-4 group-hover:translate-x-1 transition-transform text-emerald-600" />
                </Link>
              </div>
            </section>

            {/* Recent Activity */}
            <section>
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-lg font-bold">Recent Activity</h2>
                <button className="text-emerald-600 text-sm font-bold hover:underline">View All</button>
              </div>
              <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                {recentActivity.map((activity, i) => (
                  <div key={i} className={`p-4 flex items-center justify-between ${i !== recentActivity.length - 1 ? 'border-b border-stone-100' : ''}`}>
                    <div className="flex items-center gap-4">
                      <div className={`p-2 rounded-lg ${
                        activity.type === 'chat' ? 'bg-blue-50 text-blue-600' : 
                        activity.type === 'quiz' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'
                      }`}>
                        {activity.type === 'chat' ? <MessageSquare size={18} /> : 
                         activity.type === 'quiz' ? <Award size={18} /> : <BookOpen size={18} />}
                      </div>
                      <div>
                        <p className="font-bold text-sm">{activity.title}</p>
                        <p className="text-xs text-stone-500">{activity.time}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 bg-stone-100 rounded-full text-stone-600">
                      {activity.status}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-8">
            {/* Recommended */}
            <section>
              <h2 className="text-lg font-bold mb-4">Recommended for You</h2>
              <div className="space-y-4">
                {recommendedTopics.map((topic, i) => (
                  <div key={i} className="p-4 bg-white rounded-2xl border border-stone-200 hover:shadow-md transition-shadow cursor-pointer">
                    <p className="text-xs font-bold text-emerald-600 mb-1">{topic.subject}</p>
                    <h3 className="font-bold text-sm mb-2">{topic.title}</h3>
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        topic.difficulty === 'Easy' ? 'bg-green-50 text-green-600' :
                        topic.difficulty === 'Medium' ? 'bg-yellow-50 text-yellow-600' : 'bg-red-50 text-red-600'
                      }`}>
                        {topic.difficulty}
                      </span>
                      <button className="text-stone-400 hover:text-emerald-600 transition-colors">
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Study Progress */}
            <section className="bg-stone-900 text-white p-6 rounded-3xl relative overflow-hidden">
              <div className="relative z-10">
                <h2 className="text-lg font-bold mb-2">Weekly Goal</h2>
                <p className="text-stone-400 text-sm mb-6">You've completed 75% of your study goal this week. Keep it up!</p>
                <div className="w-full bg-stone-800 h-2 rounded-full mb-4">
                  <div className="bg-emerald-500 h-full rounded-full w-3/4"></div>
                </div>
                <button className="w-full py-3 bg-emerald-600 rounded-xl font-bold text-sm hover:bg-emerald-700 transition-colors">
                  Continue Learning
                </button>
              </div>
              <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-emerald-500/20 rounded-full blur-2xl"></div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
