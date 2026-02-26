
"use client";

import React, { useState, useEffect } from 'react';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay
} from 'date-fns';
import { ChevronLeft, ChevronRight, Heart, Loader2, LogOut, User as UserIcon, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Memory } from '@/lib/types';
import { MemoryModal } from './MemoryModal';
import { AuthForm } from './AuthForm';
import { cn } from '@/lib/utils';
import { 
  useFirebase,
  useCollection, 
  useMemoFirebase,
  deleteDocumentNonBlocking,
  setDocumentNonBlocking,
  signOutUser
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';

export function MemoryCalendar() {
  const { user, isUserLoading, auth, firestore } = useFirebase();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [displayName, setDisplayName] = useState('');

  // Hydrate the name from localStorage
  useEffect(() => {
    const savedName = localStorage.getItem('memory_calendar_user_name');
    if (savedName) {
      setDisplayName(savedName);
    }
  }, [user]);

  // Memoize the memories query for the current user
  const memoriesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'memories');
  }, [firestore, user?.uid]);

  const { data: memoriesList, isLoading: isMemoriesLoading } = useCollection<Memory>(memoriesQuery);

  const memories = React.useMemo(() => {
    const map: Record<string, Memory> = {};
    memoriesList?.forEach(m => {
      map[m.date] = m;
    });
    return map;
  }, [memoriesList]);

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const handleDateClick = (date: Date) => {
    if (!user) return;
    setSelectedDate(format(date, 'yyyy-MM-dd'));
    setIsModalOpen(true);
  };

  const onSaveMemory = (memoryData: Omit<Memory, 'ownerId'>) => {
    if (!user || !firestore) return;
    const memoryRef = doc(firestore, 'users', user.uid, 'memories', memoryData.date);
    setDocumentNonBlocking(memoryRef, { ...memoryData, ownerId: user.uid }, { merge: true });
  };

  const onDeleteMemory = (date: string) => {
    if (!user || !firestore) return;
    const memoryRef = doc(firestore, 'users', user.uid, 'memories', date);
    deleteDocumentNonBlocking(memoryRef);
  };

  const handleSignOut = () => {
    // Clear the stored name as requested
    localStorage.removeItem('memory_calendar_user_name');
    if (auth) {
      signOutUser(auth);
    }
  };

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-headline">Unfolding your memories...</p>
      </div>
    );
  }

  // If no user is logged in, show the redesigned AuthForm (Sign In Page)
  if (!user) {
    return <AuthForm />;
  }

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-8 space-y-8 animate-fade-in relative">
      {/* Top Left Greeting Section */}
      <div className="absolute top-4 left-4 sm:top-8 sm:left-8 flex items-center gap-2 bg-white/40 backdrop-blur-md px-5 py-2.5 rounded-full border border-primary/10 shadow-sm z-20">
        <Sparkles className="w-4 h-4 text-primary animate-pulse" />
        <span className="font-headline text-base text-primary font-medium tracking-wide">
          Hello, {displayName || 'Lovely Soul'} 💖
        </span>
      </div>

      {/* Top Right Sign Out Section */}
      <div className="absolute top-4 right-4 sm:top-8 sm:right-8 z-20">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleSignOut}
          className="bg-white/40 backdrop-blur-md rounded-full border border-primary/10 shadow-sm text-muted-foreground hover:text-destructive hover:bg-destructive/5 transition-all h-10 px-5"
        >
          <LogOut className="w-4 h-4 mr-2" />
          <span className="font-medium">Logout</span>
        </Button>
      </div>

      <header className="flex flex-col items-center gap-6 pt-20 sm:pt-8">
        <div className="text-center space-y-2">
          <h1 className="text-4xl sm:text-6xl font-headline text-primary flex items-center justify-center gap-3">
            Memory Calendar <Heart className="w-8 h-8 sm:w-12 sm:h-12 fill-primary text-primary animate-pulse" />
          </h1>
          <p className="text-muted-foreground italic font-light">Every romantic moment deserves a place in time.</p>
        </div>
        
        <div className="flex items-center gap-2 bg-white/60 backdrop-blur-lg p-2 rounded-full shadow-lg border border-primary/10">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handlePrevMonth}
            className="rounded-full hover:bg-primary/10 text-primary"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <h2 className="text-xl sm:text-2xl font-headline font-semibold text-primary px-4 min-w-[180px] sm:min-w-[220px] text-center">
            {format(currentDate, 'MMMM yyyy')}
          </h2>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleNextMonth}
            className="rounded-full hover:bg-primary/10 text-primary"
          >
            <ChevronRight className="w-5 h-5" />
          </Button>
        </div>
      </header>

      <Card className="relative overflow-hidden border-none shadow-2xl bg-white/60 backdrop-blur-md rounded-[2.5rem] min-h-[400px]">
        {isMemoriesLoading && (
          <div className="absolute inset-0 z-50 bg-white/40 backdrop-blur-[1px] flex items-center justify-center">
             <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}
        <div className="calendar-grid border-b border-primary/5 bg-primary/5">
          {weekDays.map(day => (
            <div key={day} className="py-4 text-center text-xs sm:text-sm font-semibold text-primary/60 tracking-wider uppercase">
              {day}
            </div>
          ))}
        </div>
        
        <div className="calendar-grid">
          {calendarDays.map((day, idx) => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const memory = memories[dateStr];
            const isToday = isSameDay(day, new Date());
            const isCurrentMonth = isSameMonth(day, monthStart);

            return (
              <div
                key={dateStr}
                onClick={() => handleDateClick(day)}
                className={cn(
                  "relative aspect-square sm:aspect-[4/3] p-1 sm:p-2 cursor-pointer transition-all duration-300 group overflow-hidden border-r border-b border-primary/5",
                  !isCurrentMonth && "bg-muted/10 opacity-30 grayscale",
                  isCurrentMonth && "hover:bg-primary/5 bg-white/30"
                )}
              >
                <div className="flex justify-between items-start z-10 relative">
                  <span className={cn(
                    "text-xs sm:text-sm font-medium w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full transition-all",
                    isToday ? "bg-primary text-white shadow-lg scale-110" : "text-muted-foreground group-hover:text-primary",
                    !isCurrentMonth && "text-muted-foreground/50"
                  )}>
                    {format(day, 'd')}
                  </span>
                </div>

                {memory && (
                  <div className="absolute inset-0 z-0 animate-fade-in">
                    {memory.imageData && (
                      <img 
                        src={memory.imageData} 
                        alt="" 
                        className="w-full h-full object-cover opacity-70 group-hover:opacity-100 group-hover:scale-110 transition-all duration-500"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent pointer-events-none" />
                    <div className="absolute bottom-1 sm:bottom-3 left-1 sm:left-3 right-1 sm:right-3">
                      <p className="text-[10px] sm:text-xs text-white line-clamp-1 sm:line-clamp-2 font-medium drop-shadow-md leading-tight">
                        {memory.caption}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <MemoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        date={selectedDate}
        existingMemory={selectedDate ? memories[selectedDate] : undefined}
        onSave={onSaveMemory}
        onDelete={onDeleteMemory}
      />

      <footer className="text-center text-muted-foreground/60 text-sm py-12 font-light tracking-widest uppercase">
        &bull; Crafted with love &bull; {new Date().getFullYear()} &bull;
      </footer>
    </div>
  );
}
