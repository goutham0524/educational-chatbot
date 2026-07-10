/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'student' | 'teacher' | 'admin';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  branch?: string;
  semester?: number;
  subjects?: string[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  subject?: string;
  groundingMetadata?: any;
}

export interface Quiz {
  id: string;
  topic: string;
  questions: QuizQuestion[];
  createdAt: string;
  createdBy: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  type: 'mcq' | 'true-false' | 'fill-in-the-blanks';
}

export interface StudyMaterial {
  id: string;
  title: string;
  type: 'note' | 'pdf' | 'video';
  content?: string;
  url?: string;
  subject: string;
  createdAt: string;
}
