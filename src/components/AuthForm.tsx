"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Loader2, Sparkles, Mail, Lock, User } from 'lucide-react';
import { useFirebase, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase';
import { updateProfile } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';

export function AuthForm() {
  const { auth } = useFirebase();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !name || !auth) return;
    
    setIsLoading(true);
    initiateEmailSignUp(auth, email, password)
      .then(async (userCredential) => {
        const user = userCredential.user;
        await updateProfile(user, { displayName: name.trim() });
        localStorage.setItem('memory_calendar_user_name', name.trim());
        // Auth state listener in FirebaseProvider will pick this up
      })
      .catch((error: any) => {
        setIsLoading(false);
        let message = "Could not create your account.";
        if (error.code === 'auth/email-already-in-use') {
          message = "This email is already in use. Try logging in instead.";
        } else if (error.code === 'auth/weak-password') {
          message = "Password should be at least 6 characters.";
        } else if (error.code === 'auth/invalid-email') {
          message = "Please enter a valid email address.";
        }
        
        toast({
          variant: "destructive",
          title: "Registration Failed",
          description: message,
        });
      });
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !auth) return;
    
    setIsLoading(true);
    initiateEmailSignIn(auth, email, password)
      .catch((error: any) => {
        setIsLoading(false);
        let message = "Invalid email or password.";
        if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
          message = "Invalid email or password. Please try again.";
        }
        
        toast({
          variant: "destructive",
          title: "Login Failed",
          description: message,
        });
      });
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[90vh] px-4 animate-fade-in py-12">
      <div className="mb-8 text-center">
        <div className="relative inline-block">
          <Heart className="w-16 h-16 text-primary mx-auto mb-4 animate-pulse fill-primary/20" />
          <Sparkles className="w-5 h-5 text-accent absolute -top-1 -right-1 animate-bounce" />
        </div>
        <h1 className="text-4xl sm:text-5xl font-headline text-primary mb-2">Memory Calendar</h1>
        <p className="text-muted-foreground italic font-light">Your love story, written in moments.</p>
      </div>

      <Card className="w-full max-w-md border-none shadow-2xl bg-white/80 backdrop-blur-2xl rounded-[2.5rem] overflow-hidden">
        <CardHeader className="text-center pt-8 pb-2">
          <CardTitle className="text-2xl font-headline text-primary/80">Welcome</CardTitle>
          <p className="text-sm text-muted-foreground">Sign in to access your cherished memories.</p>
        </CardHeader>
        
        <CardContent className="px-8 pb-10">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8 bg-primary/5 rounded-full p-1">
              <TabsTrigger value="login" className="rounded-full data-[state=active]:bg-primary data-[state=active]:text-white">Login</TabsTrigger>
              <TabsTrigger value="signup" className="rounded-full data-[state=active]:bg-primary data-[state=active]:text-white">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="login-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-primary/40" />
                    <Input 
                      id="login-email" 
                      type="email" 
                      placeholder="you@example.com" 
                      className="pl-10 rounded-xl border-primary/10" 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="login-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-primary/40" />
                    <Input 
                      id="login-password" 
                      type="password" 
                      placeholder="••••••••" 
                      className="pl-10 rounded-xl border-primary/10" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <Button 
                  type="submit" 
                  className="w-full rounded-xl bg-primary hover:bg-primary/90 h-12 mt-4" 
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : "Login"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Your Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-primary/40" />
                    <Input 
                      id="signup-name" 
                      placeholder="e.g. Juliet" 
                      className="pl-10 rounded-xl border-primary/10" 
                      value={name} 
                      onChange={(e) => setName(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-primary/40" />
                    <Input 
                      id="signup-email" 
                      type="email" 
                      placeholder="you@example.com" 
                      className="pl-10 rounded-xl border-primary/10" 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-primary/40" />
                    <Input 
                      id="signup-password" 
                      type="password" 
                      placeholder="••••••••" 
                      className="pl-10 rounded-xl border-primary/10" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)}
                      required 
                    />
                  </div>
                </div>
                <Button 
                  type="submit" 
                  className="w-full rounded-xl bg-primary hover:bg-primary/90 h-12 mt-4" 
                  disabled={isLoading}
                >
                  {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : "Create Account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      
      <p className="mt-8 text-xs text-muted-foreground/60 tracking-widest uppercase">
        &bull; Private & Secure Cloud Storage &bull;
      </p>
    </div>
  );
}
