/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Award, 
  CheckCircle2, 
  Timer,
  Sparkles,
  RefreshCcw,
  ChevronRight
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, QuizQuestion } from '../types';

interface QuizPageProps {
  user: UserProfile;
}

export default function QuizPage({ user }: QuizPageProps) {
  const [topic, setTopic] = useState('');
  const [quiz, setQuiz] = useState<QuizQuestion[] | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const generateQuiz = async () => {
    if (!topic.trim()) return;
    setIsGenerating(true);
    setQuiz(null);
    setCurrentQuestion(0);
    setAnswers([]);
    setShowResults(false);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate a 5-question MCQ quiz about "${topic}" for a college student. 
        Return the response in JSON format.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { 
                  type: Type.ARRAY, 
                  items: { type: Type.STRING },
                  description: "Exactly 4 options"
                },
                correctAnswer: { type: Type.STRING },
                type: { type: Type.STRING, enum: ["mcq"] }
              },
              required: ["question", "options", "correctAnswer", "type"]
            }
          }
        }
      });

      const data = JSON.parse(response.text || '[]');
      setQuiz(data);
    } catch (error) {
      console.error("Quiz Generation Error:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnswer = (answer: string) => {
    const newAnswers = [...answers];
    newAnswers[currentQuestion] = answer;
    setAnswers(newAnswers);
  };

  const calculateScore = () => {
    if (!quiz) return 0;
    return answers.reduce((score, answer, index) => {
      return answer === quiz[index].correctAnswer ? score + 1 : score;
    }, 0);
  };

  const finishQuiz = async () => {
    const score = calculateScore();
    const total = quiz?.length || 0;
    const accuracy = Math.round((score / total) * 100);

    const path = 'quizzes';
    try {
      await addDoc(collection(db, path), {
        topic,
        score,
        total,
        accuracy,
        userId: user.uid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    
    setShowResults(true);
  };

  const nextQuestion = () => {
    if (currentQuestion < (quiz?.length || 0) - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      finishQuiz();
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 p-4 md:p-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="p-2 hover:bg-white rounded-full transition-colors text-stone-600 border border-transparent hover:border-stone-200">
              <ArrowLeft size={20} />
            </Link>
            <h1 className="text-2xl font-bold">Smart Quizzes</h1>
          </div>
          <div className="flex items-center gap-2 text-stone-500 text-sm font-medium">
            <Award size={18} className="text-emerald-600" />
            <span>Level: {user.semester}th Semester</span>
          </div>
        </header>

        {!quiz && !isGenerating && !showResults && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm text-center"
          >
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Sparkles size={32} />
            </div>
            <h2 className="text-2xl font-bold mb-2">Generate a New Quiz</h2>
            <p className="text-stone-500 mb-8 max-w-md mx-auto">
              Enter a topic you've been studying, and our AI will create a personalized practice test for you.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
              <input 
                type="text" 
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Data Structures, Python, OSI Model..."
                className="flex-1 px-6 py-4 bg-stone-50 border border-stone-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
              />
              <button 
                onClick={generateQuiz}
                disabled={!topic.trim()}
                className="bg-stone-900 text-white px-8 py-4 rounded-2xl font-bold hover:bg-stone-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Generate
              </button>
            </div>
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-4">
              {['Operating Systems', 'Computer Networks', 'Mathematics', 'Digital Electronics'].map((t) => (
                <button 
                  key={t}
                  onClick={() => { setTopic(t); }}
                  className="p-3 text-xs font-bold text-stone-500 bg-stone-50 rounded-xl border border-stone-100 hover:border-emerald-200 hover:text-emerald-600 transition-all"
                >
                  {t}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {isGenerating && (
          <div className="bg-white p-12 rounded-3xl border border-stone-200 shadow-sm text-center">
            <div className="relative w-24 h-24 mx-auto mb-8">
              <div className="absolute inset-0 border-4 border-stone-100 rounded-full"></div>
              <div className="absolute inset-0 border-4 border-emerald-600 rounded-full border-t-transparent animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center text-emerald-600">
                <Sparkles size={32} />
              </div>
            </div>
            <h2 className="text-xl font-bold mb-2">Creating your quiz...</h2>
            <p className="text-stone-500">AI is analyzing "{topic}" to generate challenging questions.</p>
          </div>
        )}

        {quiz && !showResults && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center font-bold">
                  {currentQuestion + 1}
                </div>
                <div>
                  <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Question {currentQuestion + 1} of {quiz.length}</p>
                  <p className="text-sm font-bold">{topic}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-stone-400">
                <Timer size={18} />
                <span className="text-sm font-mono tracking-tighter">04:59</span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-3xl border border-stone-200 shadow-sm">
              <h3 className="text-xl font-bold mb-8 leading-tight">{quiz[currentQuestion].question}</h3>
              <div className="space-y-3">
                {quiz[currentQuestion].options.map((option, i) => (
                  <button 
                    key={i}
                    onClick={() => handleAnswer(option)}
                    className={`w-full p-4 rounded-2xl text-left border-2 transition-all flex items-center justify-between group ${
                      answers[currentQuestion] === option 
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700' 
                        : 'border-stone-100 hover:border-stone-200 text-stone-600'
                    }`}
                  >
                    <span className="font-medium">{option}</span>
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                      answers[currentQuestion] === option 
                        ? 'border-emerald-600 bg-emerald-600 text-white' 
                        : 'border-stone-200 group-hover:border-stone-300'
                    }`}>
                      {answers[currentQuestion] === option && <CheckCircle2 size={14} />}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-between items-center">
              <button 
                onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
                disabled={currentQuestion === 0}
                className="px-6 py-3 text-stone-500 font-bold disabled:opacity-30"
              >
                Previous
              </button>
              <button 
                onClick={nextQuestion}
                disabled={!answers[currentQuestion]}
                className="bg-stone-900 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 hover:bg-stone-800 transition-all disabled:opacity-50"
              >
                {currentQuestion === quiz.length - 1 ? 'Finish Quiz' : 'Next Question'}
                <ChevronRight size={18} />
              </button>
            </div>
          </motion.div>
        )}

        {showResults && quiz && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-12 rounded-[40px] border border-stone-200 shadow-xl text-center relative overflow-hidden"
          >
            <div className="relative z-10">
              <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
                <Award size={48} />
              </div>
              <h2 className="text-3xl font-bold mb-2">Quiz Completed!</h2>
              <p className="text-stone-500 mb-8">Great job! You've finished the quiz on {topic}.</p>
              
              <div className="flex justify-center gap-12 mb-12">
                <div>
                  <p className="text-4xl font-black text-emerald-600">{calculateScore()}/{quiz.length}</p>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-widest mt-1">Score</p>
                </div>
                <div>
                  <p className="text-4xl font-black text-blue-600">{Math.round((calculateScore() / quiz.length) * 100)}%</p>
                  <p className="text-xs font-bold text-stone-400 uppercase tracking-widest mt-1">Accuracy</p>
                </div>
              </div>

              <div className="space-y-4 max-w-md mx-auto mb-10">
                <button 
                  onClick={() => { setQuiz(null); setShowResults(false); }}
                  className="w-full bg-stone-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-stone-800 transition-all"
                >
                  <RefreshCcw size={20} />
                  Try Another Topic
                </button>
                <Link 
                  to="/dashboard"
                  className="w-full block py-4 text-stone-600 font-bold hover:text-stone-900 transition-colors"
                >
                  Back to Dashboard
                </Link>
              </div>
            </div>
            
            {/* Background decoration */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl opacity-50"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-50 rounded-full translate-y-1/2 -translate-x-1/2 blur-3xl opacity-50"></div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
