/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import type { FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  Send, 
  User, 
  Bot, 
  ArrowLeft, 
  MoreVertical, 
  Paperclip, 
  Mic, 
  Sparkles,
  RotateCcw,
  Volume2,
  Globe,
  ExternalLink,
  Key,
  X,
  Check
} from 'lucide-react';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, ChatMessage } from '../types';
import { generateChatResponse, generateSpeech } from '../services/geminiService';

interface ChatInterfaceProps {
  user: UserProfile;
}

export default function ChatInterface({ user }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [useSearch, setUseSearch] = useState(false);
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [customKey, setCustomKey] = useState(localStorage.getItem('CUSTOM_GEMINI_API_KEY') || '');
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(prev => prev + (prev ? ' ' : '') + transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setIsListening(true);
      recognitionRef.current.start();
    }
  };

  const handleSpeech = async (text: string, msgId: string) => {
    if (playingAudioId === msgId) {
      audioRef.current?.pause();
      setPlayingAudioId(null);
      return;
    }

    setPlayingAudioId(msgId);
    const audioUrl = await generateSpeech(text);
    if (audioUrl) {
      if (audioRef.current) {
        audioRef.current.src = audioUrl;
        audioRef.current.play();
        audioRef.current.onended = () => setPlayingAudioId(null);
      } else {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        audio.play();
        audio.onended = () => setPlayingAudioId(null);
      }
    } else {
      setPlayingAudioId(null);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load messages from Firestore (only for logged-in users)
  useEffect(() => {
    if (user.uid === 'guest') {
      // For guests, we use local state which is already initialized to []
      return;
    }

    const path = `users/${user.uid}/chats`;
    const q = query(collection(db, path), orderBy('timestamp', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate()?.toISOString() || new Date().toISOString()
      })) as ChatMessage[];
      setMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, [user.uid]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;

    const userMessageContent = input;
    setInput('');
    setIsTyping(true);

    const isGuest = user.uid === 'guest';
    const path = `users/${user.uid}/chats`;

    // Optimistically add user message for ALL users (guest and logged-in)
    const optimisticUserMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessageContent,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, optimisticUserMsg]);

    try {
      // 1. Save user message to Firestore (only if not guest)
      if (!isGuest) {
        await addDoc(collection(db, path), {
          role: 'user',
          content: userMessageContent,
          timestamp: serverTimestamp(),
        });
      }

      // 2. Get AI response using geminiService
      const history = messages.slice(-10).map(m => ({ role: m.role, content: m.content }));
      const result = await generateChatResponse(userMessageContent, history, useSearch);

      // 3. Save AI response to Firestore (or local state for guests)
      if (!isGuest) {
        await addDoc(collection(db, path), {
          role: 'model',
          content: result.text,
          timestamp: serverTimestamp(),
          groundingMetadata: result.groundingMetadata || null
        });
      } else {
        const guestAiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          content: result.text,
          timestamp: new Date().toISOString(),
          groundingMetadata: result.groundingMetadata || null
        };
        setMessages(prev => [...prev, guestAiMsg]);
      }

    } catch (error) {
      console.error("Chat Error:", error);
      const errorMessage = error instanceof Error ? error.message : "Sorry, I encountered an error. Please try again later.";
      
      const errorMsg: ChatMessage = {
        id: (Date.now() + 2).toString(),
        role: 'model',
        content: errorMessage,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errorMsg]);

      if (!isGuest) {
        try {
          await addDoc(collection(db, path), {
            role: 'model',
            content: errorMessage,
            timestamp: serverTimestamp(),
          });
        } catch (e) {
          console.error("Failed to save error to Firestore:", e);
        }
      }
    } finally {
      setIsTyping(false);
    }
  };

  const saveKey = () => {
    if (customKey.trim()) {
      localStorage.setItem('CUSTOM_GEMINI_API_KEY', customKey.trim());
    } else {
      localStorage.removeItem('CUSTOM_GEMINI_API_KEY');
    }
    setShowKeyModal(false);
    window.location.reload(); // Reload to re-initialize AI service
  };

  return (
    <div className="flex flex-col h-screen bg-stone-50">
      {/* API Key Modal */}
      <AnimatePresence>
        {showKeyModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-600">
                  <Key size={20} />
                  <h2 className="font-bold">AI Key Settings</h2>
                </div>
                <button onClick={() => setShowKeyModal(false)} className="text-stone-400 hover:text-stone-600">
                  <X size={20} />
                </button>
              </div>
              <p className="text-sm text-stone-600">
                If the bot is not responding, enter your Gemini API key here. It will be saved only in your browser.
              </p>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">Gemini API Key</label>
                <input 
                  type="password"
                  value={customKey}
                  onChange={(e) => setCustomKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full p-3 bg-stone-100 border border-stone-200 rounded-xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button 
                  onClick={saveKey}
                  className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-xl hover:bg-emerald-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={18} />
                  Save & Connect
                </button>
                <button 
                  onClick={() => {
                    localStorage.removeItem('CUSTOM_GEMINI_API_KEY');
                    setCustomKey('');
                    saveKey();
                  }}
                  className="px-4 py-3 bg-stone-100 text-stone-600 font-bold rounded-xl hover:bg-stone-200 transition-colors"
                >
                  Reset
                </button>
              </div>
              <p className="text-[10px] text-stone-400 text-center">
                Get a free key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-emerald-600 underline">Google AI Studio</a>
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white border-b border-stone-200 p-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-600">
            <ArrowLeft size={20} />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-100">
              <Bot size={24} />
            </div>
            <div>
              <h1 className="font-bold text-sm">AI Academic Tutor</h1>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Online</span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setUseSearch(!useSearch)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
              useSearch ? 'bg-blue-50 text-blue-600 ring-1 ring-blue-200' : 'bg-stone-100 text-stone-400'
            }`}
          >
            <Globe size={14} />
            {useSearch ? 'Search Active' : 'Search Off'}
          </button>
          <button 
            onClick={() => setShowKeyModal(true)}
            className={`p-2 rounded-full transition-colors ${customKey ? 'text-emerald-600 bg-emerald-50' : 'text-stone-400 hover:bg-stone-100'}`}
            title="API Key Settings"
          >
            <Key size={20} />
          </button>
          <button className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-400">
            <RotateCcw size={20} />
          </button>
          <button className="p-2 hover:bg-stone-100 rounded-full transition-colors text-stone-400">
            <MoreVertical size={20} />
          </button>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div 
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex gap-3 max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  <div className={`w-8 h-8 rounded-lg flex-shrink-0 flex items-center justify-center ${
                    msg.role === 'user' ? 'bg-stone-900 text-white' : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
                  </div>
                  <div className={`p-4 rounded-2xl shadow-sm relative group ${
                    msg.role === 'user' 
                      ? 'bg-emerald-600 text-white rounded-tr-none' 
                      : 'bg-white border border-stone-200 text-stone-800 rounded-tl-none'
                  }`}>
                    <div className="prose prose-sm max-w-none whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </div>

                    {msg.groundingMetadata?.groundingChunks && (
                      <div className="mt-4 pt-4 border-t border-stone-100">
                        <p className="text-[10px] font-bold text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-1">
                          <Globe size={10} /> Sources
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {msg.groundingMetadata.groundingChunks.map((chunk: any, i: number) => (
                            chunk.web && (
                              <a 
                                key={i}
                                href={chunk.web.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-[10px] bg-stone-50 text-stone-600 px-2 py-1 rounded-md hover:bg-stone-100 transition-colors border border-stone-200"
                              >
                                {chunk.web.title || 'Source'}
                                <ExternalLink size={8} />
                              </a>
                            )
                          ))}
                        </div>
                      </div>
                    )}

                    <div className={`flex items-center justify-between mt-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <p className={`text-[10px] opacity-50`}>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      {msg.role === 'model' && (
                        <button 
                          onClick={() => handleSpeech(msg.content, msg.id!)}
                          className={`p-1 rounded-md transition-colors ${playingAudioId === msg.id ? 'text-emerald-600 bg-emerald-50' : 'text-stone-400 hover:bg-stone-50'}`}
                        >
                          <Volume2 size={14} className={playingAudioId === msg.id ? 'animate-pulse' : ''} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          
          {isTyping && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex justify-start"
            >
              <div className="flex gap-3 items-center">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Bot size={16} />
                </div>
                <div className="bg-white border border-stone-200 p-3 rounded-2xl rounded-tl-none flex gap-1">
                  <span className="w-1.5 h-1.5 bg-stone-300 rounded-full animate-bounce"></span>
                  <span className="w-1.5 h-1.5 bg-stone-300 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1.5 h-1.5 bg-stone-300 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                </div>
              </div>
            </motion.div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Suggested Actions */}
      <div className="p-4 max-w-3xl mx-auto w-full overflow-x-auto no-scrollbar">
        <div className="flex gap-2 whitespace-nowrap pb-2">
          {[
            "Explain Binary Search",
            "Solve 2x + 5 = 15",
            "Summary of OSI Model",
            "Generate a quiz on Python",
            "Study tips for exams"
          ].map((suggestion, i) => (
            <button 
              key={i}
              onClick={() => setInput(suggestion)}
              className="px-4 py-2 bg-white border border-stone-200 rounded-full text-xs font-medium text-stone-600 hover:border-emerald-500 hover:text-emerald-600 transition-all flex items-center gap-2"
            >
              <Sparkles size={12} />
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-stone-200 p-4 sticky bottom-0">
        <form onSubmit={handleSendMessage} className="max-w-3xl mx-auto flex items-end gap-2">
          <div className="flex-1 bg-stone-100 rounded-2xl p-2 flex items-end gap-2 focus-within:ring-2 focus-within:ring-emerald-500 transition-all">
            <button type="button" className="p-2 text-stone-400 hover:text-stone-600 transition-colors">
              <Paperclip size={20} />
            </button>
            <textarea 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Ask your academic question..."
              className="flex-1 bg-transparent border-none focus:ring-0 resize-none py-2 text-sm max-h-32 outline-none"
              rows={1}
            />
            <button 
              type="button" 
              onClick={toggleListening}
              className={`p-2 transition-colors ${isListening ? 'text-emerald-600 animate-pulse' : 'text-stone-400 hover:text-stone-600'}`}
            >
              <Mic size={20} />
            </button>
          </div>
          <button 
            type="submit"
            disabled={!input.trim() || isTyping}
            className={`p-3 rounded-2xl transition-all ${
              !input.trim() || isTyping 
                ? 'bg-stone-200 text-stone-400 cursor-not-allowed' 
                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-100'
            }`}
          >
            <Send size={20} />
          </button>
        </form>
        <p className="text-[10px] text-center text-stone-400 mt-2">
          AI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}
