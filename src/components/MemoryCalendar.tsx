
"use client";

import React, { useState } from 'react';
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
import { ChevronLeft, ChevronRight, Heart, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Memory } from '@/lib/types';
import { MemoryModal } from './MemoryModal';
import { cn } from '@/lib/utils';
import { 
  useFirebase,
  useCollection, 
  useMemoFirebase,
  initiateAnonymousSignIn,
  deleteDocumentNonBlocking,
  setDocumentNonBlocking
} from '@/firebase';
import { collection, doc } from 'firebase/firestore';

export function MemoryCalendar() {
  // useFirebase provides the user state AND the service instances (auth, firestore)
  const { user, isUserLoading, auth, firestore } = useFirebase();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Memoize the memories query for the current user
  const memoriesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'memories');
  }, [firestore, user?.uid]);

  const { data: memoriesList, isLoading: isMemoriesLoading } = useCollection<Memory>(memoriesQuery);

  // Transform list to map for easy lookup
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
    if (!user) {
      initiateAnonymousSignIn(auth!);
      return;
    }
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

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse">Waking up your memories...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[80vh] px-4 text-center">
        <Heart className="w-16 h-16 text-primary mb-6 animate-bounce" />
        <h2 className="text-3xl font-headline text-primary mb-4">Your Private Memory Sanctuary</h2>
        <p className="text-muted-foreground max-w-md mb-8">
          Start your romantic journey today. Every photo you save is private to you and stored safely in our cloud.
        </p>
        <Button 
          size="lg" 
          onClick={() => initiateAnonymousSignIn(auth!)}
          className="rounded-full px-12 py-6 text-lg shadow-lg hover:shadow-xl transition-all"
        >
          Begin My Calendar
        </Button>
      </div>
    );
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
    <div className="max-w-5xl mx-auto p-4 sm:p-8 space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="space-y-1">
          <h1 className="text-4xl sm:text-5xl font-headline text-primary flex items-center justify-center sm:justify-start gap-3">
            Memory Calendar <Heart className="w-8 h-8 fill-primary text-primary" />
          </h1>
          <p className="text-muted-foreground font-light italic">Your journey, one beautiful memory at a time.</p>
        </div>
        
        <div className="flex items-center gap-2 bg-white/50 backdrop-blur-md p-2 rounded-full shadow-sm border border-primary/10">
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handlePrevMonth}
            className="rounded-full hover:bg-primary/10 text-primary"
          >
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <h2 className="text-xl font-headline font-semibold text-primary px-4 min-w-[160px] text-center">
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

      <Card className="relative overflow-hidden border-none shadow-xl bg-white/60 backdrop-blur-md rounded-3xl min-h-[400px]">
        {isMemoriesLoading && (
          <div className="absolute inset-0 z-50 bg-white/40 backdrop-blur-[1px] flex items-center justify-center">
             <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}
        <div className="calendar-grid border-b border-primary/5">
          {weekDays.map(day => (
            <div key={day} className="py-4 text-center text-sm font-semibold text-primary/60 tracking-wider uppercase">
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
                  !isCurrentMonth && "bg-muted/30 opacity-40",
                  isCurrentMonth && "hover:bg-primary/5 bg-white/30"
                )}
              >
                <div className="flex justify-between items-start z-10 relative">
                  <span className={cn(
                    "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full transition-colors",
                    isToday ? "bg-primary text-white shadow-md" : "text-muted-foreground group-hover:text-primary",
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
                        className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-1 sm:bottom-2 left-1 sm:left-2 right-1 sm:right-2">
                      <p className="text-[10px] sm:text-xs text-white line-clamp-1 sm:line-clamp-2 font-medium drop-shadow-md">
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

      <footer className="text-center text-muted-foreground/60 text-sm py-8 font-light tracking-wide">
        &copy; {new Date().getFullYear()} Memory Calendar &bull; Cherish Every Sunset
      </footer>
    </div>
  );
}
