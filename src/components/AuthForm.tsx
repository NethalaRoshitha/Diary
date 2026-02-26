
"use client";

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Loader2, Mail, Lock, User } from 'lucide-react';
import { useFirebase, initiateEmailSignIn, initiateEmailSignUp, initiateAnonymousSignIn } from '@/firebase';
import { updateProfile } from 'firebase/auth';

export function AuthForm() {
  const { auth } = useFirebase();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    initiateEmailSignIn(auth, email, password);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setIsLoading(true);
    // Note: initiateEmailSignUp is non-blocking. 
    // We'll handle the name update after the auth state changes or via a separate process, 
    // but for simplicity in this MVP, we'll use the non-blocking helper.
    initiateEmailSignUp(auth, email, password);
  };

  const handleGuest = () => {
    if (!auth) return;
    setIsLoading(true);
    initiateAnonymousSignIn(auth);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="mb-8 text-center animate-fade-in">
        <Heart className="w-16 h-16 text-primary mx-auto mb-4 animate-pulse fill-primary/20" />
        <h1 className="text-4xl font-headline text-primary mb-2">Memory Calendar</h1>
        <p className="text-muted-foreground italic">Cherish every romantic moment together.</p>
      </div>

      <Card className="w-full max-w-md border-none shadow-2xl bg-white/70 backdrop-blur-xl rounded-3xl overflow-hidden">
        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-primary/5 rounded-none h-12">
            <TabsTrigger value="login" className="data-[state=active]:bg-white data-[state=active]:text-primary rounded-none">Login</TabsTrigger>
            <TabsTrigger value="signup" className="data-[state=active]:bg-white data-[state=active]:text-primary rounded-none">Sign Up</TabsTrigger>
          </TabsList>
          
          <CardContent className="pt-8">
            <TabsContent value="login">
              <form onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="email" type="email" placeholder="your@email.com" className="pl-10 rounded-xl" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="password" type="password" className="pl-10 rounded-xl" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  </div>
                </div>
                <Button type="submit" className="w-full rounded-xl bg-primary hover:bg-primary/90 py-6 text-lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : "Sign In"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-name">Your Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="signup-name" placeholder="Lovely Soul" className="pl-10 rounded-xl" value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="signup-email" type="email" placeholder="your@email.com" className="pl-10 rounded-xl" value={email} onChange={(e) => setEmail(e.target.value)} required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="signup-password">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="signup-password" type="password" className="pl-10 rounded-xl" value={password} onChange={(e) => setPassword(e.target.value)} required />
                  </div>
                </div>
                <Button type="submit" className="w-full rounded-xl bg-primary hover:bg-primary/90 py-6 text-lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : "Create Account"}
                </Button>
              </form>
            </TabsContent>
          </CardContent>

          <CardFooter className="flex flex-col space-y-4 pb-8">
            <div className="relative w-full">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-muted" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white/10 px-2 text-muted-foreground">Or continue as</span>
              </div>
            </div>
            <Button variant="outline" className="w-full rounded-xl border-primary/20 hover:bg-primary/5" onClick={handleGuest} disabled={isLoading}>
              Guest User
            </Button>
          </CardFooter>
        </Tabs>
      </Card>
    </div>
  );
}
