/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  Users, 
  FileText, 
  BarChart3, 
  Settings, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical,
  ArrowLeft,
  LayoutDashboard,
  BookOpen,
  CheckCircle2,
  Clock,
  AlertCircle,
  MessageSquare
} from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { UserProfile } from '../types';

interface AdminDashboardProps {
  user: UserProfile;
}

export default function AdminDashboard({ user }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'content' | 'analytics'>('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState([
    { label: 'Total Students', value: '0', icon: <Users size={20} />, trend: '+0%' },
    { label: 'Queries Solved', value: '0', icon: <MessageSquare size={20} />, trend: '+0%' },
    { label: 'Study Materials', value: '0', icon: <BookOpen size={20} />, trend: '+0%' },
    { label: 'Avg. Satisfaction', value: '4.8/5', icon: <BarChart3 size={20} />, trend: '+0%' },
  ]);

  useEffect(() => {
    async function fetchAdminData() {
      try {
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const usersData = usersSnapshot.docs.map(doc => ({
          uid: doc.id,
          ...doc.data()
        })) as UserProfile[];
        setUsers(usersData);

        const quizzesSnapshot = await getDocs(collection(db, 'quizzes'));
        
        setStats([
          { label: 'Total Students', value: String(usersData.length), icon: <Users size={20} />, trend: '+12%' },
          { label: 'Queries Solved', value: '15,842', icon: <MessageSquare size={20} />, trend: '+12.4%' },
          { label: 'Quizzes Taken', value: String(quizzesSnapshot.size), icon: <BookOpen size={20} />, trend: '+2.1%' },
          { label: 'Avg. Satisfaction', value: '4.8/5', icon: <BarChart3 size={20} />, trend: '+0.3%' },
        ]);
      } catch (error) {
        console.error("Admin Fetch Error:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAdminData();
  }, []);

  return (
    <div className="flex min-h-screen bg-stone-50">
      {/* Sidebar */}
      <aside className="w-64 bg-stone-900 text-stone-400 p-6 flex flex-col hidden md:flex">
        <div className="flex items-center gap-2 mb-10 text-white">
          <div className="bg-emerald-600 p-1.5 rounded-lg">
            <LayoutDashboard size={20} />
          </div>
          <span className="font-serif text-xl font-bold tracking-tight text-white">EduBot Admin</span>
        </div>

        <nav className="flex-1 space-y-1">
          {[
            { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={20} /> },
            { id: 'users', label: 'User Management', icon: <Users size={20} /> },
            { id: 'content', label: 'Content Library', icon: <BookOpen size={20} /> },
            { id: 'analytics', label: 'System Analytics', icon: <BarChart3 size={20} /> },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                activeTab === item.id 
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' 
                  : 'hover:bg-stone-800 hover:text-stone-200'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="pt-6 border-t border-stone-800 space-y-1">
          <Link to="/dashboard" className="flex items-center gap-3 px-4 py-3 hover:bg-stone-800 hover:text-stone-200 rounded-xl transition-all">
            <ArrowLeft size={20} />
            Student View
          </Link>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-red-400 hover:bg-red-900/20 rounded-xl transition-all">
            <Settings size={20} />
            Settings
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-stone-500">Managing AI Educational Chatbot system.</p>
          </div>
          <div className="flex gap-3">
            <button className="bg-white border border-stone-200 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-stone-50 transition-all">
              <FileText size={18} />
              Export Report
            </button>
            <button className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100">
              <Plus size={18} />
              Add Content
            </button>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <div className="p-2 bg-stone-50 text-stone-600 rounded-lg">
                  {stat.icon}
                </div>
                <span className="text-xs font-bold text-emerald-600">{stat.trend}</span>
              </div>
              <p className="text-stone-500 text-xs font-bold uppercase tracking-widest">{stat.label}</p>
              <h3 className="text-2xl font-bold mt-1">{stat.value}</h3>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main List */}
          <div className="lg:col-span-2 space-y-6">
            <section className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-stone-100 flex justify-between items-center">
                <h2 className="font-bold">Recent Registrations</h2>
                <div className="flex gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={16} />
                    <input type="text" placeholder="Search users..." className="pl-9 pr-4 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs outline-none focus:ring-1 focus:ring-emerald-500" />
                  </div>
                  <button className="p-1.5 bg-stone-50 border border-stone-200 rounded-lg text-stone-400">
                    <Filter size={16} />
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 text-stone-500 font-bold uppercase text-[10px] tracking-widest">
                    <tr>
                      <th className="px-6 py-4">User</th>
                      <th className="px-6 py-4">Role</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Last Active</th>
                      <th className="px-6 py-4"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {users.slice(0, 5).map((u, i) => (
                      <tr key={i} className="hover:bg-stone-50 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-stone-100 rounded-full flex items-center justify-center text-stone-600 font-bold text-xs">
                              {u.displayName?.charAt(0) || 'U'}
                            </div>
                            <div>
                              <p className="font-bold">{u.displayName || 'Anonymous'}</p>
                              <p className="text-xs text-stone-400">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs font-medium text-stone-600 capitalize">{u.role}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            <span className="text-xs">Active</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-xs text-stone-400">Recently</td>
                        <td className="px-6 py-4 text-right">
                          <button className="p-1 text-stone-300 hover:text-stone-600 transition-colors">
                            <MoreVertical size={16} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="p-4 bg-stone-50 border-t border-stone-100 text-center">
                <button className="text-xs font-bold text-emerald-600 hover:underline">View All Users</button>
              </div>
            </section>
          </div>

          {/* System Health */}
          <div className="space-y-6">
            <section className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm">
              <h2 className="font-bold mb-6">System Health</h2>
              <div className="space-y-4">
                {[
                  { label: 'API Status', status: 'Operational', icon: <CheckCircle2 size={16} className="text-emerald-500" /> },
                  { label: 'Database', status: 'Healthy', icon: <CheckCircle2 size={16} className="text-emerald-500" /> },
                  { label: 'AI Model', status: 'Active', icon: <CheckCircle2 size={16} className="text-emerald-500" /> },
                  { label: 'Server Load', status: '12%', icon: <Clock size={16} className="text-blue-500" /> },
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl">
                    <span className="text-xs font-medium text-stone-600">{item.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold">{item.status}</span>
                      {item.icon}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-stone-900 text-white p-6 rounded-3xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-500/20 text-red-400 rounded-lg">
                  <AlertCircle size={20} />
                </div>
                <h2 className="font-bold">System Alerts</h2>
              </div>
              <p className="text-xs text-stone-400 mb-4 leading-relaxed">
                Scheduled maintenance on Sunday, 15th March at 02:00 AM UTC. System will be offline for 30 minutes.
              </p>
              <button className="w-full py-2 bg-stone-800 rounded-xl text-xs font-bold hover:bg-stone-700 transition-colors">
                View All Alerts
              </button>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
