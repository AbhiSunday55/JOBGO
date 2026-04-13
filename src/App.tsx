/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as React from "react";
import { useState, useEffect } from "react";
import { auth, db, googleProvider, OperationType, handleFirestoreError } from "@/src/lib/firebase";
import { signInWithPopup, signOut, onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { LogIn, LogOut, FileText, Mail, Briefcase, User as UserIcon } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Components (to be implemented in separate files or below)
import ResumeMaker from "./components/ResumeMaker";
import MessMail from "./components/MessMail";
import HireNow from "./components/HireNow";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        try {
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          if (userDoc.exists()) {
            setUserRole(userDoc.data().role);
          } else {
            // Default to seeker if not set
            const newUser = {
              uid: currentUser.uid,
              email: currentUser.email,
              displayName: currentUser.displayName,
              photoURL: currentUser.photoURL,
              role: "seeker",
              createdAt: serverTimestamp(),
            };
            await setDoc(doc(db, "users", currentUser.uid), newUser);
            setUserRole("seeker");
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, "users");
        }
      } else {
        setUser(null);
        setUserRole(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      toast.success("Successfully signed in!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to sign in.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      toast.success("Signed out successfully.");
    } catch (error) {
      console.error(error);
      toast.error("Failed to sign out.");
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-50">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          className="h-8 w-8 border-4 border-zinc-900 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center"
        >
          <div className="mb-8 flex justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-900 text-white shadow-xl">
              <Briefcase size={32} />
            </div>
          </div>
          <h1 className="mb-2 text-4xl font-bold tracking-tight text-zinc-900">JobGo</h1>
          <p className="mb-8 text-zinc-600">Your professional one-stop tool for career growth.</p>
          
          <Card className="border-none shadow-2xl">
            <CardHeader>
              <CardTitle>Welcome Back</CardTitle>
              <CardDescription>Sign in to access your resume, messages, and job portal.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={handleLogin} className="w-full bg-zinc-900 hover:bg-zinc-800 text-white py-6 text-lg">
                <LogIn className="mr-2 h-5 w-5" />
                Continue with Google
              </Button>
              <p className="mt-4 text-xs text-zinc-400">
                By signing in, you agree to our professional policies and terms.
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans text-zinc-900">
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <Briefcase size={18} />
            </div>
            <span className="text-xl font-bold tracking-tight">JobGo</span>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="hidden items-center gap-2 sm:flex">
              <div className="text-right">
                <p className="text-sm font-medium leading-none">{user.displayName}</p>
                <p className="text-xs text-zinc-500">{userRole === 'recruiter' ? 'Recruiter' : 'Job Seeker'}</p>
              </div>
              <img
                src={user.photoURL || ""}
                alt={user.displayName || ""}
                className="h-8 w-8 rounded-full border border-zinc-200"
                referrerPolicy="no-referrer"
              />
            </div>
            <Button variant="ghost" size="icon" onClick={handleLogout} className="text-zinc-500 hover:text-zinc-900">
              <LogOut size={20} />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
        <Tabs defaultValue="resume" className="space-y-8">
          <div className="flex justify-center">
            <TabsList className="bg-zinc-100 p-1 h-14 rounded-xl">
              <TabsTrigger value="resume" className="rounded-lg px-8 py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <FileText className="mr-2 h-4 w-4" />
                Resume Maker
              </TabsTrigger>
              <TabsTrigger value="mail" className="rounded-lg px-8 py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <Mail className="mr-2 h-4 w-4" />
                MessMail
              </TabsTrigger>
              <TabsTrigger value="hire" className="rounded-lg px-8 py-2 data-[state=active]:bg-white data-[state=active]:shadow-sm">
                <Briefcase className="mr-2 h-4 w-4" />
                HireNow
              </TabsTrigger>
            </TabsList>
          </div>

          <AnimatePresence mode="wait">
            <TabsContent value="resume">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <ResumeMaker user={user} />
              </motion.div>
            </TabsContent>
            
            <TabsContent value="mail">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <MessMail user={user} />
              </motion.div>
            </TabsContent>
            
            <TabsContent value="hire">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <HireNow user={user} userRole={userRole} />
              </motion.div>
            </TabsContent>
          </AnimatePresence>
        </Tabs>
      </main>
      <Toaster position="top-right" />
    </div>
  );
}
