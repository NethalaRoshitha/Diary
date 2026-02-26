
"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Heart, Loader2, Sparkles } from 'lucide-react';
import { useFirebase, initiateAnonymousSignIn } from '@/firebase';

export function AuthForm() {
  const { auth, user } = useFirebase();
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState('');

  // Check if name already exists in localStorage to auto-login
  useEffect(() => {
    const savedName = localStorage.getItem('memory_calendar_user_name');
    if (savedName && auth && !user) {
      setIsLoading(true);
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user]);

  const handleGetStarted = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !auth) return;
    
    setIsLoading(true);
    // Save name to localStorage as requested
    localStorage.setItem('memory_calendar_user_name', name.trim());
    // Initiate anonymous sign-in to enable Firestore access
    initiateAnonymousSignIn(auth);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 animate-fade-in">
      <div className="mb-8 text-center">
        <div className="relative inline-block">
          <Heart className="w-20 h-20 text-primary mx-auto mb-4 animate-pulse fill-primary/20" />
          <Sparkles className="w-6 h-6 text-accent absolute -top-2 -right-2 animate-bounce" />
        </div>
        <h1 className="text-5xl font-headline text-primary mb-2">Memory Calendar</h1>
        <p className="text-muted-foreground italic font-light">Where every moment becomes a forever.</p>
      </div>

      <Card className="w-full max-w-md border-none shadow-2xl bg-white/80 backdrop-blur-2xl rounded-[2.5rem] overflow-hidden p-2">
        <CardHeader className="text-center pb-2 pt-8">
          <CardTitle className="text-2xl font-headline text-primary/80">Welcome, Lovely Soul</CardTitle>
          <p className="text-sm text-muted-foreground">Tell us your name to begin your journey.</p>
        </CardHeader>
        
        <CardContent className="pt-6 pb-10 px-8">
          <form onSubmit={handleGetStarted} className="space-y-6">
            <div className="space-y-3">
              <Label htmlFor="userName" className="text-primary/70 font-medium ml-1">Your Name</Label>
              <Input 
                id="userName" 
                placeholder="e.g. Juliet" 
                className="rounded-2xl border-primary/10 bg-white/50 h-14 text-lg focus-visible:ring-primary/30" 
                value={name} 
                onChange={(e) => setName(e.target.value)} 
                required 
              />
            </div>
            <Button 
              type="submit" 
              className="w-full rounded-2xl bg-primary hover:bg-primary/90 h-14 text-xl font-headline shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]" 
              disabled={isLoading || !name.trim()}
            >
              {isLoading ? (
                <Loader2 className="animate-spin h-6 w-6" />
              ) : (
                "Get Started"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
      
      <p className="mt-8 text-xs text-muted-foreground/60 tracking-widest uppercase">
        &bull; Private & Secure &bull;
      </p>
    </div>
  );
}
