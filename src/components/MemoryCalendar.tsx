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
  isSameDay,
  getYear,
  startOfYear,
  endOfYear,
  eachMonthOfInterval,
  parseISO,
  getDay,
  isWeekend,
  differenceInDays
} from 'date-fns';
import { 
  ChevronLeft, 
  ChevronRight, 
  Heart, 
  Loader2, 
  LogOut, 
  Sparkles, 
  Camera, 
  Play, 
  Eye, 
  Edit2, 
  Menu,
  Calendar as CalendarIcon,
  Grid,
  User as UserIcon,
  BarChart3,
  TrendingUp,
  PieChart,
  Clock,
  Moon,
  Sun,
  Award,
  Star,
  Flame,
  Activity,
  Lightbulb,
  Zap,
  CalendarCheck,
  Trophy
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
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
import { updateProfile } from 'firebase/auth';

type ViewType = 'monthly' | 'yearly' | 'profile' | 'dashboard' | 'timeline' | 'yearly-report' | 'insights';

const MOODS_LIST = [
  { emoji: '😊', name: 'Happy' },
  { emoji: '😢', name: 'Sad' },
  { emoji: '😍', name: 'In Love' },
  { emoji: '😴', name: 'Tired' },
  { emoji: '😡', name: 'Angry' }
];

export function MemoryCalendar() {
  const { user, isUserLoading, auth, firestore } = useFirebase();
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [view, setView] = useState<ViewType>('monthly');
  const [displayName, setDisplayName] = useState('');
  const [profileImage, setProfileImage] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Theme management
  useEffect(() => {
    const savedTheme = localStorage.getItem('memory_calendar_theme');
    if (savedTheme === 'dark') {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    if (newTheme) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('memory_calendar_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('memory_calendar_theme', 'light');
    }
  };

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

  const handleUpdateName = async () => {
    if (!user || !displayName.trim()) return;
    try {
      await updateProfile(user, { displayName: displayName.trim() });
      localStorage.setItem('memory_calendar_user_name', displayName.trim());
      toast({ title: "Profile Updated", description: "Your name has been updated successfully!" });
    } catch (error) {
      toast({ variant: "destructive", title: "Update Failed", description: "Could not update your name." });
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

  // Comprehensive Analytics for the Dashboard
  const analytics = React.useMemo(() => {
    if (!memoriesList) return null;
    
    const currentMonthStr = format(currentDate, 'yyyy-MM');
    const monthMemories = memoriesList.filter(m => m.date.startsWith(currentMonthStr) && m.mood);
    
    const stats = MOODS_LIST.map(m => {
      const count = monthMemories.filter(mem => mem.mood === m.emoji).length;
      return {
        ...m,
        count,
        percentage: monthMemories.length > 0 ? (count / monthMemories.length) * 100 : 0
      };
    });

    const sortedStats = [...stats].sort((a, b) => b.count - a.count);
    const topMood = sortedStats[0].count > 0 ? sortedStats[0] : null;

    return {
      totalEntries: monthMemories.length,
      stats,
      topMood,
    };
  }, [memoriesList, currentDate]);

  // Smart Insights Logic
  const smartInsights = React.useMemo(() => {
    if (!memoriesList || memoriesList.length === 0) return null;

    const insights = [];

    // 1. Weekend Happiness Check
    const weekendMoods = memoriesList.filter(m => isWeekend(parseISO(m.date)));
    const weekdayMoods = memoriesList.filter(m => !isWeekend(parseISO(m.date)));
    
    const positiveMoods = ['😊', '😍'];
    const weekendPositiveCount = weekendMoods.filter(m => m.mood && positiveMoods.includes(m.mood)).length;
    const weekdayPositiveCount = weekdayMoods.filter(m => m.mood && positiveMoods.includes(m.mood)).length;

    const weekendHappinessRate = weekendMoods.length > 0 ? weekendPositiveCount / weekendMoods.length : 0;
    const weekdayHappinessRate = weekdayMoods.length > 0 ? weekdayPositiveCount / weekdayMoods.length : 0;

    if (weekendHappinessRate > weekdayHappinessRate && weekendMoods.length > 2) {
      insights.push({
        title: "Weekend Bliss",
        description: "You tend to feel much happier on weekends. Make sure to plan extra special self-care during your off days!",
        icon: Sun,
        color: "text-amber-500"
      });
    }

    // 2. Consistency Streak
    const sortedDates = memoriesList.map(m => parseISO(m.date)).sort((a, b) => a.getTime() - b.getTime());
    let maxStreak = 0;
    let currentStreak = 0;
    for (let i = 0; i < sortedDates.length; i++) {
      if (i > 0 && differenceInDays(sortedDates[i], sortedDates[i-1]) === 1) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
      if (currentStreak > maxStreak) maxStreak = currentStreak;
    }

    if (maxStreak >= 3) {
      insights.push({
        title: "Record Keeper",
        description: `Your longest consistency streak is ${maxStreak} days. Your dedication to capturing moments is truly inspiring!`,
        icon: Trophy,
        color: "text-primary"
      });
    }

    // 3. Seasonal/Holiday Activity
    const romanticSeason = memoriesList.filter(m => m.date.includes('-02-'));
    if (romanticSeason.length > 5) {
      insights.push({
        title: "Seasonal Romantic",
        description: "February is your most active month for creating memories. You truly embrace the season of love.",
        icon: Heart,
        color: "text-rose-500"
      });
    }

    // 4. Mood Stability
    const uniqueMoods = new Set(memoriesList.map(m => m.mood).filter(Boolean)).size;
    if (uniqueMoods <= 2 && memoriesList.length > 10) {
      insights.push({
        title: "Emotional Anchor",
        description: "Your moods have been incredibly stable lately. You have a very grounded and peaceful presence.",
        icon: Activity,
        color: "text-emerald-500"
      });
    }

    // Fallback insight if none generated
    if (insights.length === 0) {
      insights.push({
        title: "Beginning the Journey",
        description: "Keep recording your moods and moments. As you add more memories, I'll uncover your unique patterns!",
        icon: Sparkles,
        color: "text-accent"
      });
    }

    return insights;
  }, [memoriesList]);

  // Yearly Mood Report Analytics
  const yearlyReport = React.useMemo(() => {
    if (!memoriesList) return null;
    const year = getYear(currentDate);
    const yearMemories = memoriesList.filter(m => m.date.startsWith(year.toString()));
    
    if (yearMemories.length === 0) return null;

    const monthData: Record<string, Record<string, number>> = {};
    yearMemories.forEach(m => {
      const monthName = format(parseISO(m.date), 'MMMM');
      if (!monthData[monthName]) monthData[monthName] = {};
      if (m.mood) {
        monthData[monthName][m.mood] = (monthData[monthName][m.mood] || 0) + 1;
      }
    });

    const getTopMonthForEmoji = (emoji: string) => {
      let topMonth = null;
      let maxCount = 0;
      Object.entries(monthData).forEach(([month, moods]) => {
        const count = moods[emoji] || 0;
        if (count > maxCount) {
          maxCount = count;
          topMonth = month;
        }
      });
      return topMonth ? { month: topMonth, count: maxCount } : null;
    };

    const happiest = getTopMonthForEmoji('😊');
    const emotional = getTopMonthForEmoji('😢');
    const passionate = getTopMonthForEmoji('😍');

    let summary = "Every moment is a gift.";
    if (happiest) summary = `You were happiest in ${happiest.month} 💖`;
    else if (yearMemories.length > 0) summary = `You've captured ${yearMemories.length} memories this year ✨`;

    return {
      year,
      totalMemories: yearMemories.length,
      happiest,
      emotional,
      passionate,
      summary
    };
  }, [memoriesList, currentDate]);

  // Timeline Memories sorted chronologically (newest first)
  const timelineMemories = React.useMemo(() => {
    if (!memoriesList) return [];
    return [...memoriesList].sort((a, b) => b.date.localeCompare(a.date));
  }, [memoriesList]);

  // Monthly Mood Summary for header
  const moodSummary = React.useMemo(() => {
    if (!analytics || analytics.totalEntries === 0) return null;
    const top = analytics.topMood;
    if (!top) return null;

    return {
      topMood: top.emoji,
      count: top.count,
      name: top.name,
    };
  }, [analytics]);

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

  const yearMonths = eachMonthOfInterval({
    start: startOfYear(currentDate),
    end: endOfYear(currentDate)
  });

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const NavItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active?: boolean, onClick: () => void }) => (
    <button
      onClick={() => { onClick(); setIsSidebarOpen(false); }}
      className={cn(
        "flex items-center gap-4 w-full p-4 rounded-2xl transition-all duration-300 group",
        active 
          ? "bg-primary text-primary-foreground shadow-md" 
          : "hover:bg-primary/5 text-muted-foreground hover:text-primary"
      )}
    >
      <Icon className={cn("w-5 h-5", active ? "text-primary-foreground" : "group-hover:scale-110 transition-transform")} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const MiniCalendar = ({ monthDate }: { monthDate: Date }) => {
    const mStart = startOfMonth(monthDate);
    const mEnd = endOfMonth(mStart);
    const sDate = startOfWeek(mStart);
    const eDate = endOfWeek(mEnd);
    const days = eachDayOfInterval({ start: sDate, end: eDate });

    return (
      <div className="grid grid-cols-7 gap-[2px] bg-primary/5 p-2 rounded-xl">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
          <div key={`${d}-${idx}`} className="text-[7px] text-center font-bold text-primary/40 pb-1">{d}</div>
        ))}
        {days.map((d, idx) => {
          const dStr = format(d, 'yyyy-MM-dd');
          const hasMemory = memories[dStr];
          const isCurrentMonth = isSameMonth(d, mStart);
          const isToday = isSameDay(d, new Date());
          return (
            <div 
              key={`${dStr}-${idx}`} 
              className={cn(
                "aspect-square rounded-[2px] flex items-center justify-center transition-all",
                isCurrentMonth ? "bg-white/50 dark:bg-white/10" : "bg-transparent opacity-0",
                hasMemory && isCurrentMonth ? "bg-primary/20" : "text-primary/40",
                isToday && "ring-1 ring-primary/50"
              )}
            >
              {isCurrentMonth && (
                <span className={cn(
                  "text-[6px] font-medium",
                  hasMemory ? "text-primary font-bold" : "text-primary/40"
                )}>
                  {format(d, 'd')}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-8 animate-fade-in relative min-h-screen">
      
      {/* Top Left Navigation and Greeting */}
      <div className="fixed top-4 left-4 sm:top-8 sm:left-8 z-[60] flex items-center gap-4">
        <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="bg-white/60 dark:bg-black/60 backdrop-blur-md rounded-full shadow-md border border-primary/10 hover:bg-white dark:hover:bg-black/80 h-12 w-12 text-primary">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] border-none bg-white/95 dark:bg-black/95 backdrop-blur-xl p-0">
            <div className="h-full flex flex-col">
              <SheetHeader className="p-8 pb-4">
                <SheetTitle className="text-3xl font-headline text-primary flex items-center gap-2">
                  Memories <Heart className="w-6 h-6 fill-primary" />
                </SheetTitle>
              </SheetHeader>
              
              <div className="flex-1 px-4 space-y-2 py-4">
                <NavItem 
                  icon={CalendarIcon} 
                  label="Present Slide" 
                  active={view === 'monthly'} 
                  onClick={() => setView('monthly')} 
                />
                <NavItem 
                  icon={Clock} 
                  label="Timeline" 
                  active={view === 'timeline'} 
                  onClick={() => setView('timeline')} 
                />
                <NavItem 
                  icon={Grid} 
                  label="Whole Calendar" 
                  active={view === 'yearly'} 
                  onClick={() => setView('yearly')} 
                />
                <NavItem 
                  icon={Award} 
                  label="Yearly Report" 
                  active={view === 'yearly-report'} 
                  onClick={() => setView('yearly-report')} 
                />
                <NavItem 
                  icon={Lightbulb} 
                  label="Smart Insights" 
                  active={view === 'insights'} 
                  onClick={() => setView('insights')} 
                />
                <NavItem 
                  icon={BarChart3} 
                  label="Mood Dashboard" 
                  active={view === 'dashboard'} 
                  onClick={() => setView('dashboard')} 
                />
                <NavItem 
                  icon={UserIcon} 
                  label="Profile" 
                  active={view === 'profile'} 
                  onClick={() => setView('profile')} 
                />
                <NavItem 
                  icon={Play} 
                  label="Slideshow" 
                  onClick={handleOpenSlideshow} 
                />
              </div>

              <div className="p-4 border-t border-primary/5">
                <NavItem 
                  icon={LogOut} 
                  label="Logout" 
                  onClick={handleSignOut} 
                />
              </div>
            </div>
          </SheetContent>
        </Sheet>

        {/* Dynamic Greeting Text */}
        {(view === 'monthly' || view === 'yearly' || view === 'timeline' || view === 'dashboard' || view === 'yearly-report' || view === 'insights') && (
          <div className="bg-white/40 dark:bg-black/40 backdrop-blur-md px-6 py-2 rounded-full border border-primary/10 shadow-sm animate-fade-in">
            <p className="font-headline text-primary font-medium tracking-wide flex items-center gap-2 whitespace-nowrap">
              Hello, {displayName} 💖
            </p>
          </div>
        )}
      </div>

      {/* Top Right Controls */}
      <div className="fixed top-4 right-4 sm:top-8 sm:right-8 z-[60] flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="bg-white/60 dark:bg-black/60 backdrop-blur-md rounded-full shadow-md border border-primary/10 hover:bg-white dark:hover:bg-black/80 h-12 w-12 text-primary"
        >
          {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </Button>

        {(view === 'monthly' || view === 'yearly' || view === 'timeline' || view === 'yearly-report' || view === 'insights') && (
          <>
            <Button
              onClick={() => setIsEditMode(!isEditMode)}
              className={cn(
                "rounded-full h-12 px-4 sm:px-6 transition-all shadow-md backdrop-blur-md border",
                isEditMode 
                  ? "bg-primary text-primary-foreground border-transparent hover:bg-primary/90" 
                  : "bg-white/60 dark:bg-black/60 border-primary/10 text-primary hover:bg-white dark:hover:bg-black/80"
              )}
            >
              {isEditMode ? <Edit2 className="w-5 h-5 sm:mr-2" /> : <Eye className="w-5 h-5 sm:mr-2" />}
              <span className="font-medium hidden sm:inline">{isEditMode ? "Edit Mode" : "View Mode"}</span>
            </Button>
            
            {memoriesList && memoriesList.length > 0 && (
              <Button
                onClick={handleOpenSlideshow}
                className="rounded-full bg-accent hover:bg-accent/90 text-white shadow-md border border-white/20 transition-all hover:scale-105 h-12 px-4 sm:px-6"
              >
                <Play className="w-5 h-5 sm:mr-2 fill-white" />
                <span className="font-medium hidden sm:inline">Slideshow</span>
              </Button>
            )}
          </>
        )}
      </div>

      <header className="flex flex-col items-center gap-6 pt-16 sm:pt-10">
        <div className="text-center space-y-2">
          <h1 className="text-4xl sm:text-6xl font-headline text-primary flex items-center justify-center gap-3">
            {view === 'timeline' ? 'Our Story' : view === 'yearly-report' ? 'Yearly Report' : view === 'insights' ? 'Smart Insights' : 'Memory Calendar'} <Heart className="w-8 h-8 sm:w-12 sm:h-12 fill-primary text-primary animate-pulse" />
          </h1>
          <p className="text-muted-foreground italic font-light">Every romantic moment deserves a place in time.</p>
        </div>
        
        {/* Date Selector and Mood Summary */}
        {(view === 'monthly' || view === 'dashboard') && (
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 bg-white/60 dark:bg-black/60 backdrop-blur-lg p-2 rounded-full shadow-lg border border-primary/10">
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

            <div className="animate-fade-in transition-all duration-500">
              <div className="px-6 py-2 rounded-full border border-primary/10 bg-white/40 dark:bg-black/40 backdrop-blur-md shadow-sm">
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
        )}

        {(view === 'yearly' || view === 'yearly-report') && (
          <div className="flex items-center gap-4 bg-white/60 dark:bg-black/60 backdrop-blur-lg p-2 rounded-full shadow-lg border border-primary/10">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setCurrentDate(subMonths(currentDate, 12))}
              className="rounded-full hover:bg-primary/10 text-primary"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <h2 className="text-xl sm:text-2xl font-headline font-semibold text-primary px-4 min-w-[120px] text-center">
              Year {getYear(currentDate)}
            </h2>
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setCurrentDate(addMonths(currentDate, 12))}
              className="rounded-full hover:bg-primary/10 text-primary"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        )}
      </header>

      <main className="transition-all duration-500 pb-20">
        {/* Month View Container */}
        {view === 'monthly' && (
          <Card className="relative overflow-hidden border-none shadow-2xl bg-white/60 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem] min-h-[400px] animate-fade-in">
            {isMemoriesLoading && (
              <div className="absolute inset-0 z-50 bg-white/40 dark:bg-black/40 backdrop-blur-[1px] flex items-center justify-center">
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
                    key={`${dateStr}-${idx}`}
                    onClick={() => handleDateClick(day)}
                    className={cn(
                      "relative aspect-square sm:aspect-[4/3] p-1 sm:p-2 cursor-pointer transition-all duration-300 group overflow-hidden border-r border-b border-primary/5",
                      !isCurrentMonth && "bg-muted/10 opacity-30 grayscale",
                      isCurrentMonth && "hover:bg-primary/5 bg-white/30 dark:bg-white/5"
                    )}
                  >
                    <div className="flex justify-between items-start z-10 relative">
                      <span className={cn(
                        "text-xs sm:text-sm font-medium w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center rounded-full transition-all",
                        isToday ? "bg-primary text-primary-foreground shadow-lg scale-110" : "text-muted-foreground group-hover:text-primary",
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
        )}

        {/* Timeline View Container */}
        {view === 'timeline' && (
          <div className="max-w-3xl mx-auto space-y-12 py-8 animate-fade-in">
            {timelineMemories.length > 0 ? (
              timelineMemories.map((memory) => {
                const isCurrentMonth = memory.date.startsWith(format(currentDate, 'yyyy-MM'));
                return (
                  <Card 
                    key={memory.date}
                    onClick={() => {
                      setCurrentDate(parseISO(memory.date));
                      setView('monthly');
                    }}
                    className={cn(
                      "group border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem] overflow-hidden cursor-pointer hover:shadow-2xl hover:-translate-y-1 transition-all duration-500",
                      isCurrentMonth && "ring-2 ring-primary/30 ring-offset-4"
                    )}
                  >
                    <div className="flex flex-col md:flex-row">
                      {memory.imageData && (
                        <div className="md:w-2/5 aspect-[4/3] md:aspect-auto overflow-hidden">
                          <img 
                            src={memory.imageData} 
                            alt="" 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" 
                          />
                        </div>
                      )}
                      <div className="flex-1 p-8 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">
                              {format(parseISO(memory.date), 'EEEE')}
                            </p>
                            <h3 className="text-2xl font-headline text-primary">
                              {format(parseISO(memory.date), 'MMMM do, yyyy')}
                            </h3>
                          </div>
                          {memory.mood && (
                            <span className="text-4xl group-hover:scale-125 transition-transform duration-300">
                              {memory.mood}
                            </span>
                          )}
                        </div>
                        <div className="pt-4 border-t border-primary/5">
                          <p className="text-lg italic font-light text-primary/80 leading-relaxed font-headline">
                            "{memory.caption || "A moment captured in time..."}"
                          </p>
                        </div>
                        <div className="flex justify-end pt-4">
                          <Button variant="ghost" size="sm" className="text-xs text-primary group-hover:underline">
                            View in Calendar →
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })
            ) : (
              <div className="text-center py-20 bg-white/40 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem] border border-dashed border-primary/20">
                <Heart className="w-16 h-16 text-primary/10 mx-auto mb-4" />
                <h3 className="text-2xl font-headline text-primary/60">Your story hasn't started yet.</h3>
                <p className="text-muted-foreground mt-2">Switch to Edit Mode on the calendar to capture your first memory!</p>
                <Button 
                  onClick={() => setView('monthly')} 
                  variant="outline" 
                  className="mt-8 rounded-full border-primary/20 text-primary hover:bg-primary/5"
                >
                  Go to Calendar
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Year View Container */}
        {view === 'yearly' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-fade-in">
            {yearMonths.map((month) => {
              const monthStr = format(month, 'yyyy-MM');
              const monthMemories = memoriesList?.filter(m => m.date.startsWith(monthStr)) || [];
              const memoryCount = monthMemories.length;
              const isTodayMonth = isSameMonth(month, new Date());

              return (
                <Card 
                  key={monthStr} 
                  className={cn(
                    "hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 cursor-pointer border-none bg-white/80 dark:bg-black/40 backdrop-blur-md overflow-hidden rounded-[2rem] group flex flex-col",
                    isTodayMonth && "ring-2 ring-primary ring-offset-2"
                  )}
                  onClick={() => {
                    setCurrentDate(month);
                    setView('monthly');
                  }}
                >
                  <CardHeader className={cn(
                    "py-4 flex flex-row items-center justify-between border-b border-primary/5 transition-colors",
                    isTodayMonth ? "bg-primary/10" : "bg-primary/5"
                  )}>
                    <CardTitle className="text-lg font-headline text-primary">
                      {format(month, 'MMMM')}
                    </CardTitle>
                    <div className="flex items-center gap-1.5">
                      {memoryCount > 0 && (
                        <>
                          <Heart className="w-3.5 h-3.5 text-primary fill-primary animate-pulse" />
                          <span className="text-[10px] font-bold text-primary/60">{memoryCount}</span>
                        </>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <MiniCalendar monthDate={month} />
                    {monthMemories.length > 0 && (
                      <div className="flex -space-x-2 overflow-hidden justify-center items-center h-10">
                        {monthMemories.filter(m => m.imageData).slice(0, 3).map((m, idx) => (
                          <Avatar key={idx} className="border-2 border-white dark:border-primary/20 shadow-sm h-8 w-8 hover:z-10 transition-transform hover:scale-110">
                            <AvatarImage src={m.imageData} className="object-cover" />
                            <AvatarFallback>M</AvatarFallback>
                          </Avatar>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        {/* Yearly Report View Container */}
        {view === 'yearly-report' && (
          <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            {yearlyReport ? (
              <>
                <Card className="border-none shadow-2xl bg-white/60 dark:bg-black/40 backdrop-blur-lg rounded-[2.5rem] p-10 text-center space-y-6">
                  <div className="relative inline-block">
                    <Award className="w-20 h-20 text-primary mx-auto mb-4 animate-bounce" />
                    <Sparkles className="w-6 h-6 text-accent absolute -top-2 -right-2 animate-pulse" />
                  </div>
                  <h2 className="text-3xl sm:text-4xl font-headline text-primary">Annual Reflection</h2>
                  <p className="text-2xl font-light italic text-primary/80 font-headline leading-relaxed">
                    "{yearlyReport.summary}"
                  </p>
                  <div className="pt-6 border-t border-primary/5">
                    <p className="text-muted-foreground uppercase tracking-widest text-xs font-bold">Total Moments Captured</p>
                    <p className="text-5xl font-headline text-primary mt-2">{yearlyReport.totalMemories}</p>
                  </div>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <Card className="border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] p-6 text-center space-y-4 hover:scale-105 transition-transform duration-300 group">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                      <Star className="w-6 h-6" />
                    </div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Happiest Month</p>
                    {yearlyReport.happiest ? (
                      <div>
                        <p className="text-2xl font-headline text-primary">{yearlyReport.happiest.month}</p>
                        <p className="text-sm text-muted-foreground mt-1">{yearlyReport.happiest.count} happy days 😊</p>
                      </div>
                    ) : <p className="text-muted-foreground italic">No happy data</p>}
                  </Card>

                  <Card className="border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] p-6 text-center space-y-4 hover:scale-105 transition-transform duration-300 group">
                    <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center mx-auto text-accent group-hover:bg-accent group-hover:text-white transition-colors">
                      <Activity className="w-6 h-6" />
                    </div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Most Emotional</p>
                    {yearlyReport.emotional ? (
                      <div>
                        <p className="text-2xl font-headline text-primary">{yearlyReport.emotional.month}</p>
                        <p className="text-sm text-muted-foreground mt-1">{yearlyReport.emotional.count} emotional days 😢</p>
                      </div>
                    ) : <p className="text-muted-foreground italic">No emotional data</p>}
                  </Card>

                  <Card className="border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] p-6 text-center space-y-4 hover:scale-105 transition-transform duration-300 group">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                      <Flame className="w-6 h-6" />
                    </div>
                    <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Most Passionate</p>
                    {yearlyReport.passionate ? (
                      <div>
                        <p className="text-2xl font-headline text-primary">{yearlyReport.passionate.month}</p>
                        <p className="text-sm text-muted-foreground mt-1">{yearlyReport.passionate.count} in-love days 😍</p>
                      </div>
                    ) : <p className="text-muted-foreground italic">No passion data</p>}
                  </Card>
                </div>
              </>
            ) : (
              <div className="text-center py-20 bg-white/40 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem] border border-dashed border-primary/20">
                < Award className="w-16 h-16 text-primary/10 mx-auto mb-4" />
                <h3 className="text-2xl font-headline text-primary/60">A year of growth awaits.</h3>
                <p className="text-muted-foreground mt-2">Start adding memories to see your yearly reflection!</p>
              </div>
            )}
          </div>
        )}

        {/* Smart Insights View Container */}
        {view === 'insights' && (
          <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
            <Card className="border-none shadow-2xl bg-white/60 dark:bg-black/40 backdrop-blur-lg rounded-[2.5rem] p-8 text-center space-y-4">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto text-primary animate-pulse">
                <Zap className="w-8 h-8" />
              </div>
              <h2 className="text-3xl font-headline text-primary">Life Pulse Insights</h2>
              <p className="text-muted-foreground italic max-w-lg mx-auto">
                Discover the hidden rhythms of your life. We analyze your recorded moments to show you how you're truly living.
              </p>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {smartInsights ? smartInsights.map((insight, idx) => (
                <Card 
                  key={idx} 
                  className="border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] p-6 hover:scale-105 transition-all duration-300 group"
                  style={{ animationDelay: `${idx * 150}ms` }}
                >
                  <div className="flex gap-4 items-start">
                    <div className={cn("p-3 rounded-2xl bg-white/50 dark:bg-white/5 shadow-sm group-hover:scale-110 transition-transform", insight.color)}>
                      <insight.icon className="w-6 h-6" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xl font-headline text-primary">{insight.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{insight.description}</p>
                    </div>
                  </div>
                </Card>
              )) : (
                <div className="col-span-2 text-center py-20 bg-white/40 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem] border border-dashed border-primary/20">
                  <Lightbulb className="w-16 h-16 text-primary/10 mx-auto mb-4" />
                  <p className="text-muted-foreground italic">Add more memories to unlock smart insights!</p>
                </div>
              )}
            </div>

            <Card className="border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] p-8 text-center">
              <div className="flex flex-col items-center gap-2">
                 <CalendarCheck className="w-8 h-8 text-accent mb-2" />
                 <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Consistency Score</p>
                 <div className="w-full max-w-xs mt-4">
                    <Progress value={memoriesList ? Math.min((memoriesList.length / 30) * 100, 100) : 0} className="h-3 bg-primary/10" />
                    <p className="text-[10px] text-muted-foreground mt-2 italic">You've recorded {memoriesList?.length || 0} moments so far. Reach 30 for advanced analytics!</p>
                 </div>
              </div>
            </Card>
          </div>
        )}

        {/* Mood Dashboard Container */}
        {view === 'dashboard' && analytics && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
            {/* Summary Card */}
            <Card className="md:col-span-1 border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] p-8 flex flex-col justify-center text-center space-y-6">
              <div className="space-y-2">
                <p className="text-muted-foreground uppercase tracking-widest text-xs font-semibold">Total Entries</p>
                <h3 className="text-6xl font-headline text-primary font-bold">{analytics.totalEntries}</h3>
                <p className="text-sm text-muted-foreground">recorded in {format(currentDate, 'MMMM')}</p>
              </div>
              
              <div className="pt-4 border-t border-primary/5">
                <p className="text-muted-foreground uppercase tracking-widest text-xs font-semibold mb-4">Top Emotion</p>
                {analytics.topMood ? (
                  <div className="space-y-2">
                    <span className="text-6xl block animate-bounce">{analytics.topMood.emoji}</span>
                    <p className="text-2xl font-headline text-primary font-bold">{analytics.topMood.name}</p>
                    <p className="text-sm text-muted-foreground">{analytics.topMood.count} days matching this mood</p>
                  </div>
                ) : (
                  <p className="text-muted-foreground italic">No data recorded yet.</p>
                )}
              </div>
            </Card>

            {/* Bar Chart Card */}
            <Card className="md:col-span-2 border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] p-8 space-y-8">
              <div className="flex items-center justify-between">
                <CardTitle className="text-2xl font-headline text-primary flex items-center gap-2">
                  <TrendingUp className="w-6 h-6" /> Mood Distribution
                </CardTitle>
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground bg-primary/5 px-3 py-1 rounded-full">
                  <PieChart className="w-3.5 h-3.5" /> Percentage View
                </div>
              </div>

              <div className="space-y-6">
                {analytics.stats.map((stat) => (
                  <div key={stat.emoji} className="space-y-2 group">
                    <div className="flex justify-between items-end">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl group-hover:scale-125 transition-transform">{stat.emoji}</span>
                        <span className="font-medium text-primary/80">{stat.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-bold text-primary">{stat.count} days</span>
                        <span className="text-[10px] text-muted-foreground ml-2">({Math.round(stat.percentage)}%)</span>
                      </div>
                    </div>
                    
                    {/* Simple HTML/CSS Bar Chart using Progress component */}
                    <div className="relative h-4 w-full bg-primary/5 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all duration-1000 ease-out"
                        style={{ width: `${stat.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 text-center">
                <p className="text-xs text-muted-foreground italic">
                  * Based on your self-reported moods for {format(currentDate, 'MMMM yyyy')}
                </p>
              </div>
            </Card>
          </div>
        )}

        {/* Profile View Container */}
        {view === 'profile' && (
          <Card className="max-w-md mx-auto border-none shadow-2xl bg-white/80 dark:bg-black/40 backdrop-blur-2xl rounded-[2.5rem] overflow-hidden animate-fade-in">
            <CardHeader className="text-center pt-10">
              <CardTitle className="text-3xl font-headline text-primary">Your Profile</CardTitle>
              <p className="text-muted-foreground">Personalize your memory experience</p>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
              <div className="flex flex-col items-center gap-4">
                <div 
                  className="relative cursor-pointer group" 
                  onClick={() => document.getElementById('profile-upload-full')?.click()}
                >
                  <Avatar className="h-32 w-32 border-4 border-primary/20 shadow-xl transition-transform group-hover:scale-105">
                    <AvatarImage src={profileImage} className="object-cover" />
                    <AvatarFallback className="bg-primary/10 text-primary text-4xl">
                      {displayName.charAt(0).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="absolute inset-0 bg-black/20 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Camera className="w-8 h-8 text-white" />
                  </div>
                  <input 
                    id="profile-upload-full" 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleProfileImageChange}
                  />
                </div>
                <p className="text-xs text-muted-foreground uppercase tracking-widest">Click photo to change</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="profile-name">How should we call you?</Label>
                  <Input 
                    id="profile-name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="rounded-xl border-primary/10 h-12"
                    placeholder="Enter your lovely name"
                  />
                </div>
                <Button 
                  onClick={handleUpdateName}
                  className="w-full rounded-xl bg-primary hover:bg-primary/90 h-12"
                >
                  Save Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>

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
        memories={memoriesList?.filter(m => m.imageData).sort((a,b) => a.date.localeCompare(b.date)) || []}
      />

      <footer className="text-center text-muted-foreground/60 text-sm py-12 font-light tracking-widest uppercase">
        &bull; Crafted with love &bull; {new Date().getFullYear()} &bull;
      </footer>
    </div>
  );
}
