/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, getDocFromServer } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  login: (role?: UserRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Validate Connection to Firestore as requested
  useEffect(() => {
    async function testConnection() {
      console.log("Testing Firestore connection...");
      try {
        if (!db) {
          console.error("Firestore db is not initialized");
          return;
        }
        await getDocFromServer(doc(db, 'test', 'connection'));
        console.log("Firestore connection test completed");
      } catch (error) {
        console.warn("Firestore connection test failed (this might be expected if the collection doesn't exist):", error);
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration. The client is offline.");
        }
      }
    }
    testConnection();
  }, []);

  useEffect(() => {
    console.log("Setting up Auth listener...");
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      console.log("Auth state changed:", firebaseUser ? `User logged in: ${firebaseUser.email}` : "No user");
      try {
        if (firebaseUser) {
          // Fetch profile from Firestore
          console.log("Fetching user profile for UID:", firebaseUser.uid);
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            console.log("User profile found:", userDoc.data());
            setUser(userDoc.data() as UserProfile);
          } else {
            console.log("No user profile found, creating new profile...");
            const isAdminEmail = firebaseUser.email === import.meta.env.VITE_ADMIN_EMAIL;
            const newUser: UserProfile = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'User',
              role: isAdminEmail ? 'admin' : 'student',
              createdAt: new Date().toISOString(),
            };
            
            await setDoc(doc(db, 'users', firebaseUser.uid), {
              ...newUser,
              createdAt: serverTimestamp()
            });
            setUser(newUser);
          }
        } else {
          // Provide a guest user so the app doesn't crash
          setUser({
            uid: 'guest',
            email: 'guest@example.com',
            displayName: 'Guest Student',
            role: 'student',
            createdAt: new Date().toISOString()
          });
        }
      } catch (error) {
        console.error("Error in Auth state listener:", error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const login = async (role: UserRole = 'student') => {
    console.log("Login function called with role:", role);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      console.log("signInWithPopup successful for:", result.user.email);
      
      // Check if profile exists, if not create with specified role
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (!userDoc.exists()) {
        console.log("Creating profile after login for new user...");
        const isAdminEmail = result.user.email === import.meta.env.VITE_ADMIN_EMAIL;
        const newUser: UserProfile = {
          uid: result.user.uid,
          email: result.user.email || '',
          displayName: result.user.displayName || 'User',
          role: isAdminEmail ? 'admin' : role,
          createdAt: new Date().toISOString(),
        };
        
        await setDoc(doc(db, 'users', result.user.uid), {
          ...newUser,
          createdAt: serverTimestamp()
        });
        console.log("Profile created successfully after login");
        setUser(newUser);
      } else {
        console.log("Profile already exists, listener will handle state update");
      }
    } catch (error) {
      console.error("Error during login process:", error);
      throw error;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
