/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  BookOpen, 
  Search, 
  Download, 
  FileText, 
  Video, 
  ExternalLink,
  Plus,
  Filter,
  Sparkles,
  X
} from 'lucide-react';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { GoogleGenAI } from "@google/genai";
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserProfile, StudyMaterial } from '../types';

interface NotesPageProps {
  user: UserProfile;
}

export default function NotesPage({ user }: NotesPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newMaterial, setNewMaterial] = useState({
    title: '',
    type: 'note' as const,
    subject: '',
    content: '',
    url: ''
  });

  useEffect(() => {
    const path = 'materials';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const mats = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()?.toLocaleDateString() || 'Recently'
      })) as StudyMaterial[];
      setMaterials(mats);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });

    return () => unsubscribe();
  }, []);

  const handleUpload = async (e: FormEvent) => {
    e.preventDefault();
    const path = 'materials';
    try {
      await addDoc(collection(db, path), {
        ...newMaterial,
        createdBy: user.uid,
        createdAt: serverTimestamp()
      });
      setShowUploadModal(false);
      setNewMaterial({ title: '', type: 'note', subject: '', content: '', url: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const generateAINotes = async () => {
    const topic = prompt("Enter a topic to generate study notes for:");
    if (!topic) return;

    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `Generate comprehensive study notes for the topic: "${topic}". 
        Include key definitions, main points, and a summary. 
        Format the output clearly with headings.`,
      });

      const path = 'materials';
      await addDoc(collection(db, path), {
        title: `AI Notes: ${topic}`,
        type: 'note',
        subject: 'AI Generated',
        content: response.text || "Failed to generate notes.",
        createdBy: user.uid,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("AI Generation Error:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredMaterials = materials.filter(m => 
    m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-stone-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Link to="/dashboard" className="p-2 hover:bg-white rounded-full transition-colors text-stone-600 border border-transparent hover:border-stone-200">
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Study Materials</h1>
              <p className="text-stone-500 text-sm">Access your notes, PDFs, and tutorial videos.</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={generateAINotes}
              disabled={isGenerating}
              className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100 disabled:opacity-50"
            >
              <Sparkles size={18} className={isGenerating ? 'animate-spin' : ''} />
              {isGenerating ? 'Generating...' : 'AI Generate Notes'}
            </button>
          </div>
        </header>

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" size={20} />
            <input 
              type="text" 
              placeholder="Search by title or subject..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-stone-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            />
          </div>
          <button className="px-6 py-3 bg-white border border-stone-200 rounded-2xl text-stone-600 font-bold flex items-center gap-2 hover:bg-stone-50 transition-all">
            <Filter size={20} />
            Filter
          </button>
        </div>

        {/* Materials Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMaterials.map((material, i) => (
            <motion.div 
              key={material.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="bg-white p-6 rounded-3xl border border-stone-200 shadow-sm hover:shadow-md transition-all group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl ${
                  material.type === 'note' ? 'bg-blue-50 text-blue-600' :
                  material.type === 'pdf' ? 'bg-red-50 text-red-600' : 'bg-purple-50 text-purple-600'
                }`}>
                  {material.type === 'note' ? <FileText size={24} /> :
                   material.type === 'pdf' ? <BookOpen size={24} /> : <Video size={24} />}
                </div>
                <button className="text-stone-300 hover:text-stone-600 transition-colors">
                  <Download size={20} />
                </button>
              </div>
              <p className="text-xs font-bold text-emerald-600 mb-1 uppercase tracking-wider">{material.subject}</p>
              <h3 className="font-bold text-lg mb-4 leading-tight group-hover:text-emerald-600 transition-colors">{material.title}</h3>
              <div className="flex items-center justify-between pt-4 border-t border-stone-100">
                <span className="text-xs text-stone-400 font-medium">{material.createdAt}</span>
                <button className="text-stone-900 font-bold text-sm flex items-center gap-1 hover:gap-2 transition-all">
                  Open
                  <ExternalLink size={14} />
                </button>
              </div>
            </motion.div>
          ))}
          
          {/* Add New Placeholder */}
          <button 
            onClick={() => setShowUploadModal(true)}
            className="border-2 border-dashed border-stone-200 rounded-3xl p-6 flex flex-col items-center justify-center text-stone-400 hover:border-emerald-300 hover:text-emerald-600 transition-all group"
          >
            <div className="w-12 h-12 rounded-full bg-stone-50 flex items-center justify-center mb-4 group-hover:bg-emerald-50 transition-colors">
              <Plus size={24} />
            </div>
            <span className="font-bold text-sm">Upload Material</span>
          </button>
        </div>

        {/* Upload Modal */}
        <AnimatePresence>
          {showUploadModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white w-full max-w-lg rounded-[32px] p-8 shadow-2xl relative"
              >
                <button 
                  onClick={() => setShowUploadModal(false)}
                  className="absolute top-6 right-6 p-2 hover:bg-stone-100 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>

                <h2 className="text-2xl font-bold mb-6">Upload Study Material</h2>
                
                <form onSubmit={handleUpload} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-stone-700">Title</label>
                    <input 
                      type="text" 
                      required
                      value={newMaterial.title}
                      onChange={(e) => setNewMaterial({...newMaterial, title: e.target.value})}
                      placeholder="e.g. Introduction to Algorithms"
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-stone-700">Type</label>
                      <select 
                        value={newMaterial.type}
                        onChange={(e) => setNewMaterial({...newMaterial, type: e.target.value as any})}
                        className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                      >
                        <option value="note">Note</option>
                        <option value="pdf">PDF</option>
                        <option value="video">Video</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-stone-700">Subject</label>
                      <input 
                        type="text" 
                        required
                        value={newMaterial.subject}
                        onChange={(e) => setNewMaterial({...newMaterial, subject: e.target.value})}
                        placeholder="e.g. Computer Science"
                        className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-stone-700">URL (Optional)</label>
                    <input 
                      type="url" 
                      value={newMaterial.url}
                      onChange={(e) => setNewMaterial({...newMaterial, url: e.target.value})}
                      placeholder="https://example.com/material"
                      className="w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full bg-stone-900 text-white py-4 rounded-xl font-bold hover:bg-stone-800 transition-all mt-4"
                  >
                    Save Material
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {filteredMaterials.length === 0 && (
          <div className="text-center py-24">
            <div className="w-16 h-16 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4 text-stone-400">
              <Search size={32} />
            </div>
            <h3 className="text-xl font-bold text-stone-800">No materials found</h3>
            <p className="text-stone-500">Try adjusting your search or filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
