/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import GetStarted from './pages/GetStarted';
import Dashboard from './pages/Dashboard';
import ChatInterface from './pages/ChatInterface';
import QuizPage from './pages/QuizPage';
import NotesPage from './pages/NotesPage';
import AdminDashboard from './pages/AdminDashboard';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<GetStarted />} />
      
      {/* Publicly Accessible Routes (Guest or Auth) */}
      <Route path="/dashboard" element={<Dashboard user={user!} />} />
      <Route path="/chat" element={<ChatInterface user={user!} />} />
      <Route path="/quiz" element={<QuizPage user={user!} />} />
      <Route path="/notes" element={<NotesPage user={user!} />} />
      
      {/* Admin Route */}
      <Route 
        path="/admin" 
        element={user?.role === 'admin' || user?.role === 'teacher' ? <AdminDashboard user={user} /> : <Navigate to="/dashboard" />} 
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Router>
          <div className="min-h-screen bg-stone-50 text-stone-900 font-sans">
            <AppRoutes />
          </div>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}
