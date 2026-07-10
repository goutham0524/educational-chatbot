/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowRight, BookOpen, MessageSquare, Award, Sparkles } from 'lucide-react';

export default function GetStarted() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col">
      {/* Navigation */}
      <nav className="p-6 flex justify-between items-center max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-600 p-1.5 rounded-lg text-white">
            <GraduationCap size={24} />
          </div>
          <span className="font-serif text-2xl font-bold tracking-tight">EduBot AI</span>
        </div>
        <button 
          onClick={() => navigate('/login')}
          className="text-stone-600 font-bold hover:text-emerald-600 transition-colors"
        >
          Sign In
        </button>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full text-sm font-bold mb-8 border border-emerald-100">
            <Sparkles size={16} />
            The Future of Learning is Here
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight leading-tight">
            Master any subject with <br />
            <span className="text-emerald-600 italic">AI-powered tutoring</span>
          </h1>
          
          <p className="text-xl text-stone-500 mb-12 max-w-2xl mx-auto leading-relaxed">
            Get instant answers, personalized quizzes, and smart study notes. 
            EduBot AI is your 24/7 academic companion designed to help you excel.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button 
              onClick={() => navigate('/dashboard')}
              className="px-8 py-4 bg-stone-900 text-white rounded-2xl font-bold text-lg flex items-center gap-3 hover:bg-stone-800 transition-all shadow-xl shadow-stone-200 group"
            >
              Get Started for Free
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
            <p className="text-stone-400 text-sm">No credit card required</p>
          </div>
        </motion.div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-3 gap-8 mt-24 w-full">
          {[
            { 
              icon: <MessageSquare className="text-blue-600" />, 
              title: "Instant Doubt Solving", 
              desc: "Ask any question and get clear, step-by-step explanations instantly.",
              bg: "bg-blue-50"
            },
            { 
              icon: <Award className="text-emerald-600" />, 
              title: "Smart Quizzes", 
              desc: "Test your knowledge with AI-generated quizzes tailored to your level.",
              bg: "bg-emerald-50"
            },
            { 
              icon: <BookOpen className="text-purple-600" />, 
              title: "Personalized Notes", 
              desc: "Generate concise study summaries and notes from any topic.",
              bg: "bg-purple-50"
            }
          ].map((feature, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.1 }}
              className="p-8 bg-white rounded-[32px] border border-stone-100 shadow-sm text-left hover:shadow-md transition-shadow"
            >
              <div className={`w-12 h-12 ${feature.bg} rounded-2xl flex items-center justify-center mb-6`}>
                {feature.icon}
              </div>
              <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
              <p className="text-stone-500 leading-relaxed">{feature.desc}</p>
            </motion.div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="p-12 border-t border-stone-100 text-center text-stone-400 text-sm">
        © 2026 EduBot AI. Empowering students worldwide.
      </footer>
    </div>
  );
}
