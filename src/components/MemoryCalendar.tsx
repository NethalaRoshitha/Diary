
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
import { ChevronLeft, ChevronRight, Heart, Loader2, LogOut, Sparkles, Camera, Play, Eye, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Memory } from '@/lib/types';
import { MemoryModal } from './MemoryModal';
import { Slideshow } from './Slideshow';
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
import { useToast } from '@/hooks/use-toast';

export function MemoryCalendar() {
  const { user, isUserLoading, auth, firestore } = useFirebase();
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [profileImage, setProfileImage] = useState<string>('');

  // Hydrate the name and profile image from profile or localStorage
  useEffect(() => {
    if (user) {
      const name = user.displayName || localStorage.getItem('memory_calendar_user_name') || 'Lovely Soul';
      setDisplayName(name);
      
      const savedImage = localStorage.getItem('memory_calendar_profile_image');
      if (savedImage) {
        setProfileImage(savedImage);
      }
    }
  }, [user]);

  const handleProfileImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setProfileImage(result);
        localStorage.setItem('memory_calendar_profile_image', result);
      };
      reader.readAsDataURL(file);
    }
  };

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

  // Calculate Monthly Mood Summary
  const moodSummary = React.useMemo(() => {
    if (!memoriesList) return null;
    
    const currentMonthStr = format(currentDate, 'yyyy-MM');
    const monthMemories = memoriesList.filter(m => m.date.startsWith(currentMonthStr) && m.mood);
    
    if (monthMemories.length === 0) return null;
    
    const counts: Record<string, number> = {};
    monthMemories.forEach(m => {
      if (m.mood) {
        counts[m.mood] = (counts[m.mood] || 0) + 1;
      }
    });
    
    let topMood = '';
    let maxCount = 0;
    
    Object.entries(counts).forEach(([mood, count]) => {
      if (count > maxCount) {
        maxCount = count;
        topMood = mood;
      }
    });

    const moodNames: Record<string, string> = {
      '😊': 'Happy',
      '😢': 'Sad',
      '😍': 'In Love',
      '😴': 'Tired',
      '😡': 'Angry'
    };

    return {
      topMood,
      count: maxCount,
      name: moodNames[topMood] || 'Vibing',
    };
  }, [memoriesList, currentDate]);

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const handleDateClick = (date: Date) => {
    if (!user) return;
    const dateStr = format(date, 'yyyy-MM-dd');
    setSelectedDate(dateStr);
    setIsModalOpen(true);
  };

  const onSaveMemory = (memoryData: Omit<Memory, 'ownerId'>) => {
    if (!user || !firestore) return;
    const memoryRef = doc(firestore, 'users', user.uid, 'memories', memoryData.date);
    
    const cleanData: any = {
      ...memoryData,
      ownerId: user.uid
    };
    
    Object.keys(cleanData).forEach(key => {
      if (cleanData[key] === undefined) {
        delete cleanData[key];
      }
    });

    setDocumentNonBlocking(memoryRef, cleanData, { merge: true });
  };

  const onDeleteMemory = (date: string) => {
    if (!user || !firestore) return;
    const memoryRef = doc(firestore, 'users', user.uid, 'memories', date);
    deleteDocumentNonBlocking(memoryRef);
  };

  const handleSignOut = () => {
    localStorage.removeItem('memory_calendar_user_name');
    localStorage.removeItem('memory_calendar_profile_image');
    if (auth) {
      signOutUser(auth);
    }
  };

  const handleOpenSlideshow = () => {
    const hasImages = memoriesList?.some(m => m.imageData);
    if (!hasImages) {
      toast({
        title: "No photos found",
        description: "Upload some photos to your dates to see them in the slideshow!",
      });
      return;
    }
    setIsSlideshowOpen(true);
  };

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-headline">Unfolding your memories...</p>
      </div>
    );
  }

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
      {/* Top Left Greeting with Profile Picture */}
      <div className="absolute top-4 left-4 sm:top-8 sm:left-8 flex items-center gap-3 bg-white/40 backdrop-blur-md px-4 py-2 rounded-full border border-primary/10 shadow-sm z-20 group">
        <div 
          className="relative cursor-pointer" 
          onClick={() => document.getElementById('profile-upload')?.click()}
        >
          <Avatar className="h-10 w-10 border-2 border-primary/20 transition-transform group-hover:scale-105">
            <AvatarImage src={profileImage} className="object-cover animate-fade-in" />
            <AvatarFallback className="bg-primary/10 text-primary">
              {displayName.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-1 shadow-sm border border-primary/10 opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="w-3 h-3 text-primary" />
          </div>
          <input 
            id="profile-upload" 
            type="file" 
            accept="image/*" 
            className="hidden" 
            onChange={handleProfileImageChange}
          />
        </div>
        <div className="flex flex-col">
          <span className="font-headline text-sm sm:text-base text-primary font-medium tracking-wide">
            {displayName} 💖
          </span>
        </div>
      </div>

      {/* Top Right Actions */}
      <div className="absolute top-4 right-4 sm:top-8 sm:right-8 z-20 flex flex-wrap justify-end gap-2">
        <Button
          onClick={() => setIsEditMode(!isEditMode)}
          className={cn(
            "rounded-full h-10 px-5 transition-all",
            isEditMode ? "bg-primary text-white shadow-lg" : "bg-white/40 backdrop-blur-md border border-primary/10 text-primary hover:bg-primary/5"
          )}
        >
          {isEditMode ? <Edit2 className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
          <span className="font-medium">{isEditMode ? "Edit Mode Active" : "Switch to Edit Mode"}</span>
        </Button>
        
        {memoriesList && memoriesList.length > 0 && (
          <Button
            onClick={handleOpenSlideshow}
            className="rounded-full bg-accent hover:bg-accent/90 text-white shadow-md border border-white/20 transition-all hover:scale-105 h-10 px-5"
          >
            <Play className="w-4 h-4 mr-2 fill-white" />
            <span className="font-medium">Slideshow</span>
          </Button>
        )}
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

      <header className="flex flex-col items-center gap-6 pt-32 sm:pt-20">
        <div className="text-center space-y-2">
          <h1 className="text-4xl sm:text-6xl font-headline text-primary flex items-center justify-center gap-3">
            Memory Calendar <Heart className="w-8 h-8 sm:w-12 sm:h-12 fill-primary text-primary animate-pulse" />
          </h1>
          <p className="text-muted-foreground italic font-light">Every romantic moment deserves a place in time.</p>
        </div>
        
        <div className="flex flex-col items-center gap-4">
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

          {/* Mood Summary Section */}
          <div className="animate-fade-in transition-all duration-500">
            <div className="px-6 py-2 rounded-full border border-primary/10 bg-white/40 backdrop-blur-md shadow-sm">
              {moodSummary ? (
                <p className="text-sm sm:text-base text-primary font-medium flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent" />
                  {format(currentDate, 'MMMM')} Mood: 
                  <span className="font-bold underline decoration-accent/30 decoration-2 underline-offset-4">
                    Mostly {moodSummary.name} {moodSummary.topMood}
                  </span>
                  <span className="text-muted-foreground font-light text-xs italic ml-1">
                    ({moodSummary.count} {moodSummary.count === 1 ? 'day' : 'days'})
                  </span>
                </p>
              ) : (
                <p className="text-sm text-muted-foreground font-light italic flex items-center gap-2">
                  No mood data for {format(currentDate, 'MMMM')} yet.
                </p>
              )}
            </div>
          </div>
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
          {calendarDays.map((day) => {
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
                  
                  {memory?.mood && (
                    <span className="text-sm sm:text-lg animate-fade-in transition-transform group-hover:scale-125">
                      {memory.mood}
                    </span>
                  )}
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
        isEditMode={isEditMode}
      />

      <Slideshow 
        isOpen={isSlideshowOpen}
        onClose={() => setIsSlideshowOpen(false)}
        memories={memoriesList?.filter(m => m.imageData) || []}
      />

      <footer className="text-center text-muted-foreground/60 text-sm py-12 font-light tracking-widest uppercase">
        &bull; Crafted with love &bull; {new Date().getFullYear()} &bull;
      </footer>
    </div>
  );
}
