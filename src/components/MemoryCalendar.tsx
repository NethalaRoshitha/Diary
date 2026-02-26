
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
  Trophy,
  BookText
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

const viewMap: Record<string, ViewType> = {
  '#month': 'monthly',
  '#year': 'yearly',
  '#profile': 'profile',
  '#dashboard': 'dashboard',
  '#timeline': 'timeline',
  '#yearly-report': 'yearly-report',
  '#insights': 'insights',
};

const hashMap: Record<ViewType, string> = {
  'monthly': '#month',
  'yearly': '#year',
  'profile': '#profile',
  'dashboard': '#dashboard',
  'timeline': '#timeline',
  'yearly-report': '#yearly-report',
  'insights': '#insights',
};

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
  const [reflectionsMap, setReflectionsMap] = useState<Record<string, boolean>>({});

  // App-style routing logic
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash || '#month';
      const mappedView = viewMap[hash];
      if (mappedView) {
        setView(mappedView);
      }
    };

    // Initialize routing
    if (window.location.hash) {
      handleHashChange();
    } else {
      window.location.hash = '#month';
    }

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (newView: ViewType) => {
    window.location.hash = hashMap[newView];
    setIsSidebarOpen(false);
  };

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

  // Load reflections status
  const updateReflectionsStatus = () => {
    if (!user) return;
    const status: Record<string, boolean> = {};
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(monthStart);
    const days = eachDayOfInterval({ start: startOfWeek(monthStart), end: endOfWeek(monthEnd) });
    
    days.forEach(day => {
      const dateStr = format(day, 'yyyy-MM-dd');
      const reflectionKey = `reflection_${user.uid}_${dateStr}`;
      const reflection = localStorage.getItem(reflectionKey);
      if (reflection && reflection.trim()) {
        status[dateStr] = true;
      }
    });
    setReflectionsMap(status);
  };

  useEffect(() => {
    updateReflectionsStatus();
    window.addEventListener('reflection-updated', updateReflectionsStatus);
    return () => window.removeEventListener('reflection-updated', updateReflectionsStatus);
  }, [user, currentDate]);

  // Hydrate the name and profile image
  useEffect(() => {
    if (user) {
      const name = user.displayName || localStorage.getItem('memory_calendar_user_name') || 'Lovely Soul';
      setDisplayName(name);
      const savedImage = localStorage.getItem('memory_calendar_profile_image');
      if (savedImage) setProfileImage(savedImage);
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

  const memoriesQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'memories');
  }, [firestore, user?.uid]);

  const { data: memoriesList, isLoading: isMemoriesLoading } = useCollection<Memory>(memoriesQuery);

  const memories = React.useMemo(() => {
    const map: Record<string, Memory> = {};
    memoriesList?.forEach(m => { map[m.date] = m; });
    return map;
  }, [memoriesList]);

  const analytics = React.useMemo(() => {
    if (!memoriesList) return null;
    const currentMonthStr = format(currentDate, 'yyyy-MM');
    const monthMemories = memoriesList.filter(m => m.date.startsWith(currentMonthStr) && m.mood);
    const stats = MOODS_LIST.map(m => {
      const count = monthMemories.filter(mem => mem.mood === m.emoji).length;
      return { ...m, count, percentage: monthMemories.length > 0 ? (count / monthMemories.length) * 100 : 0 };
    });
    const sortedStats = [...stats].sort((a, b) => b.count - a.count);
    const topMood = sortedStats[0].count > 0 ? sortedStats[0] : null;
    return { totalEntries: monthMemories.length, stats, topMood };
  }, [memoriesList, currentDate]);

  const smartInsights = React.useMemo(() => {
    if (!memoriesList || memoriesList.length === 0) return null;
    const insights = [];
    const weekendMoods = memoriesList.filter(m => isWeekend(parseISO(m.date)));
    const weekdayMoods = memoriesList.filter(m => !isWeekend(parseISO(m.date)));
    const positiveMoods = ['😊', '😍'];
    const weekendPositiveCount = weekendMoods.filter(m => m.mood && positiveMoods.includes(m.mood)).length;
    const weekdayPositiveCount = weekdayMoods.filter(m => m.mood && positiveMoods.includes(m.mood)).length;
    const weekendHappinessRate = weekendMoods.length > 0 ? weekendPositiveCount / weekendMoods.length : 0;
    const weekdayHappinessRate = weekdayMoods.length > 0 ? weekdayPositiveCount / weekdayMoods.length : 0;

    if (weekendHappinessRate > weekdayHappinessRate && weekendMoods.length > 2) {
      insights.push({ title: "Weekend Bliss", description: "You tend to feel much happier on weekends. Make sure to plan extra special self-care!", icon: Sun, color: "text-amber-500" });
    }

    const sortedDates = memoriesList.map(m => parseISO(m.date)).sort((a, b) => a.getTime() - b.getTime());
    let maxStreak = 0; let currentStreak = 0;
    for (let i = 0; i < sortedDates.length; i++) {
      if (i > 0 && differenceInDays(sortedDates[i], sortedDates[i-1]) === 1) { currentStreak++; } else { currentStreak = 1; }
      if (currentStreak > maxStreak) maxStreak = currentStreak;
    }
    if (maxStreak >= 3) {
      insights.push({ title: "Record Keeper", description: `Your longest consistency streak is ${maxStreak} days! Keep writing your journey.`, icon: Trophy, color: "text-primary" });
    }
    
    // Add stability insight
    if (memoriesList.length > 5) {
      const moodsCount: Record<string, number> = {};
      memoriesList.forEach(m => { if(m.mood) moodsCount[m.mood] = (moodsCount[m.mood] || 0) + 1; });
      const values = Object.values(moodsCount);
      const max = Math.max(...values);
      if (max > memoriesList.length * 0.6) {
        insights.push({ title: "Emotional Anchor", description: "You've been remarkably steady lately. Your emotional baseline is very strong.", icon: Activity, color: "text-blue-500" });
      }
    }

    return insights.length > 0 ? insights : null;
  }, [memoriesList]);

  const yearlyReport = React.useMemo(() => {
    if (!memoriesList) return null;
    const year = getYear(currentDate);
    const yearMemories = memoriesList.filter(m => m.date.startsWith(year.toString()));
    if (yearMemories.length === 0) return null;
    const monthData: Record<string, Record<string, number>> = {};
    yearMemories.forEach(m => {
      const monthName = format(parseISO(m.date), 'MMMM');
      if (!monthData[monthName]) monthData[monthName] = {};
      if (m.mood) monthData[monthName][m.mood] = (monthData[monthName][m.mood] || 0) + 1;
    });
    const getTopMonthForEmoji = (emoji: string) => {
      let topMonth = null; let maxCount = 0;
      Object.entries(monthData).forEach(([month, moods]) => {
        const count = moods[emoji] || 0;
        if (count > maxCount) { maxCount = count; topMonth = month; }
      });
      return topMonth ? { month: topMonth, count: maxCount } : null;
    };
    const happiest = getTopMonthForEmoji('😊');
    const mostLoving = getTopMonthForEmoji('😍');
    const summary = happiest ? `You were happiest in ${happiest.month} 💖` : `You've captured ${yearMemories.length} memories this year ✨`;
    return { year, totalMemories: yearMemories.length, happiest, mostLoving, summary };
  }, [memoriesList, currentDate]);

  const timelineMemories = React.useMemo(() => {
    if (!memoriesList) return [];
    return [...memoriesList].sort((a, b) => b.date.localeCompare(a.date));
  }, [memoriesList]);

  const moodSummary = React.useMemo(() => {
    if (!analytics || analytics.totalEntries === 0 || !analytics.topMood) return null;
    return { topMood: analytics.topMood.emoji, count: analytics.topMood.count, name: analytics.topMood.name };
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
    const cleanData: any = { ...memoryData, ownerId: user.uid };
    Object.keys(cleanData).forEach(key => { if (cleanData[key] === undefined) delete cleanData[key]; });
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
    if (auth) signOutUser(auth);
  };

  const handleOpenSlideshow = () => {
    const hasImages = memoriesList?.some(m => m.imageData);
    if (!hasImages) {
      toast({ title: "No photos found", description: "Upload some photos to see them in the slideshow!" });
      return;
    }
    setIsSlideshowOpen(true);
  };

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-headline">Unfolding your diary...</p>
      </div>
    );
  }

  if (!user) return <AuthForm />;

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(monthStart);
  const calendarDays = eachDayOfInterval({ start: startOfWeek(monthStart), end: endOfWeek(monthEnd) });
  const yearMonths = eachMonthOfInterval({ start: startOfYear(currentDate), end: endOfYear(currentDate) });
  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const NavItem = ({ icon: Icon, label, active, onClick }: { icon: any, label: string, active?: boolean, onClick: () => void }) => (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-4 w-full p-4 rounded-2xl transition-all duration-300 group",
        active ? "bg-primary text-primary-foreground shadow-md" : "hover:bg-primary/5 text-muted-foreground hover:text-primary"
      )}
    >
      <Icon className={cn("w-5 h-5", active ? "text-primary-foreground" : "group-hover:scale-110 transition-transform")} />
      <span className="font-medium">{label}</span>
    </button>
  );

  const MiniCalendar = ({ monthDate }: { monthDate: Date }) => {
    const mStart = startOfMonth(monthDate);
    const days = eachDayOfInterval({ start: startOfWeek(mStart), end: endOfWeek(endOfMonth(mStart)) });
    return (
      <div className="grid grid-cols-7 gap-[2px] bg-primary/5 p-2 rounded-xl">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
          <div key={`${d}-${idx}`} className="text-[7px] text-center font-bold text-primary/40 pb-1">{d}</div>
        ))}
        {days.map((d, idx) => {
          const isCurrentMonth = isSameMonth(d, mStart);
          const hasMemory = memories[format(d, 'yyyy-MM-dd')];
          return (
            <div key={idx} className={cn("aspect-square rounded-[2px] flex items-center justify-center", isCurrentMonth ? "bg-white/50 dark:bg-white/10" : "bg-transparent opacity-0", hasMemory && isCurrentMonth && "bg-primary/20")}>
              {isCurrentMonth && <span className={cn("text-[6px]", hasMemory ? "text-primary font-bold" : "text-primary/40")}>{format(d, 'd')}</span>}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-8 animate-fade-in relative min-h-screen">
      
      <div className="fixed top-4 left-4 sm:top-8 sm:left-8 z-[60] flex items-center gap-4">
        <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="bg-white/60 dark:bg-black/60 backdrop-blur-md rounded-full shadow-md border border-primary/10 h-12 w-12 text-primary">
              <Menu className="w-6 h-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] border-none bg-white/95 dark:bg-black/95 backdrop-blur-xl p-0">
            <div className="h-full flex flex-col">
              <SheetHeader className="p-8 pb-4">
                <SheetTitle className="text-3xl font-headline text-primary flex items-center gap-2">My Diary <Heart className="w-6 h-6 fill-primary" /></SheetTitle>
              </SheetHeader>
              <div className="flex-1 px-4 space-y-2 py-4">
                <NavItem icon={CalendarIcon} label="Monthly Calendar" active={view === 'monthly'} onClick={() => navigateTo('monthly')} />
                <NavItem icon={Clock} label="Timeline" active={view === 'timeline'} onClick={() => navigateTo('timeline')} />
                <NavItem icon={Grid} label="Whole Calendar" active={view === 'yearly'} onClick={() => navigateTo('yearly')} />
                <NavItem icon={Award} label="Yearly Report" active={view === 'yearly-report'} onClick={() => navigateTo('yearly-report')} />
                <NavItem icon={Lightbulb} label="Smart Insights" active={view === 'insights'} onClick={() => navigateTo('insights')} />
                <NavItem icon={BarChart3} label="Mood Dashboard" active={view === 'dashboard'} onClick={() => navigateTo('dashboard')} />
                <NavItem icon={UserIcon} label="Profile" active={view === 'profile'} onClick={() => navigateTo('profile')} />
                <NavItem icon={Play} label="Slideshow" onClick={handleOpenSlideshow} />
              </div>
              <div className="p-4 border-t border-primary/5">
                <NavItem icon={LogOut} label="Logout" onClick={handleSignOut} />
              </div>
            </div>
          </SheetContent>
        </Sheet>
        <div className="bg-white/40 dark:bg-black/40 backdrop-blur-md px-6 py-2 rounded-full border border-primary/10 shadow-sm">
          <p className="font-headline text-primary font-medium flex items-center gap-2">Hello, {displayName} 💖</p>
        </div>
      </div>

      <div className="fixed top-4 right-4 sm:top-8 sm:right-8 z-[60] flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={toggleTheme} className="bg-white/60 dark:bg-black/60 backdrop-blur-md rounded-full h-12 w-12 text-primary">
          {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </Button>
        <Button onClick={() => setIsEditMode(!isEditMode)} className={cn("rounded-full h-12 px-6 backdrop-blur-md border", isEditMode ? "bg-primary text-primary-foreground" : "bg-white/60 dark:bg-black/60 text-primary")}>
          {isEditMode ? <Edit2 className="w-5 h-5 sm:mr-2" /> : <Eye className="w-5 h-5 sm:mr-2" />}
          <span className="hidden sm:inline">{isEditMode ? "Edit Mode" : "View Mode"}</span>
        </Button>
      </div>

      <header className="flex flex-col items-center gap-6 pt-16 sm:pt-10">
        <div className="text-center space-y-2">
          <h1 className="text-4xl sm:text-6xl font-headline text-primary flex items-center justify-center gap-3">
            {view === 'timeline' ? 'My Journey' : view === 'yearly-report' ? 'Yearly Summary' : view === 'insights' ? 'Diary Insights' : 'Emotional Diary'} <Heart className="w-8 h-8 sm:w-12 sm:h-12 fill-primary text-primary animate-pulse" />
          </h1>
        </div>
        {(view === 'monthly' || view === 'dashboard') && (
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-2 bg-white/60 dark:bg-black/60 backdrop-blur-lg p-2 rounded-full shadow-lg border border-primary/10">
              <Button variant="ghost" size="icon" onClick={handlePrevMonth} className="rounded-full text-primary"><ChevronLeft /></Button>
              <h2 className="text-xl font-headline font-semibold text-primary px-4 min-w-[200px] text-center">{format(currentDate, 'MMMM yyyy')}</h2>
              <Button variant="ghost" size="icon" onClick={handleNextMonth} className="rounded-full text-primary"><ChevronRight /></Button>
            </div>
            {moodSummary && (
              <div className="px-6 py-2 rounded-full border border-primary/10 bg-white/40 dark:bg-black/40 backdrop-blur-md">
                <p className="text-sm text-primary font-medium flex items-center gap-2">Mostly {moodSummary.name} {moodSummary.topMood}</p>
              </div>
            )}
          </div>
        )}
      </header>

      <main key={view} className="transition-all duration-500 pb-20 animate-fade-in">
        {view === 'monthly' && (
          <Card className="relative overflow-hidden border-none shadow-2xl bg-white/60 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem]">
            <div className="calendar-grid border-b border-primary/5 bg-primary/5">
              {weekDays.map(day => <div key={day} className="py-4 text-center text-xs font-semibold text-primary/60">{day}</div>)}
            </div>
            <div className="calendar-grid">
              {calendarDays.map((day, idx) => {
                const dateStr = format(day, 'yyyy-MM-dd');
                const memory = memories[dateStr];
                const hasReflection = reflectionsMap[dateStr];
                const isToday = isSameDay(day, new Date());
                const isCurrentMonth = isSameMonth(day, monthStart);
                return (
                  <div key={idx} onClick={() => handleDateClick(day)} className={cn("relative aspect-square sm:aspect-[4/3] p-1 sm:p-2 cursor-pointer transition-all border-r border-b border-primary/5", !isCurrentMonth ? "bg-muted/10 opacity-30" : "hover:bg-primary/5 bg-white/30 dark:bg-white/5")}>
                    <div className="flex justify-between items-start">
                      <span className={cn("text-xs font-medium w-6 h-6 flex items-center justify-center rounded-full", isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{format(day, 'd')}</span>
                      {hasReflection && <BookText className="w-3 h-3 text-primary animate-pulse" />}
                    </div>
                    {memory?.mood && <span className="absolute top-1 right-1 text-sm">{memory.mood}</span>}
                    {memory?.imageData && (
                      <div className="absolute inset-0 z-0">
                        <img src={memory.imageData} className="w-full h-full object-cover opacity-70" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                        <p className="absolute bottom-1 left-1 right-1 text-[10px] text-white line-clamp-1">{memory.caption}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {view === 'timeline' && (
          <div className="max-w-3xl mx-auto space-y-12 py-8">
            {timelineMemories.map((memory) => (
              <Card 
                key={memory.date} 
                onClick={() => { 
                  setCurrentDate(parseISO(memory.date)); 
                  setSelectedDate(memory.date);
                  setIsModalOpen(true);
                  navigateTo('monthly'); 
                }} 
                className="border-none shadow-xl bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem] overflow-hidden cursor-pointer hover:scale-[1.02] transition-all"
              >
                <div className="flex flex-col md:flex-row">
                  {memory.imageData && <div className="md:w-2/5 aspect-video md:aspect-auto"><img src={memory.imageData} className="w-full h-full object-cover" /></div>}
                  <div className="flex-1 p-8 space-y-4">
                    <div className="flex justify-between items-start">
                      <h3 className="text-2xl font-headline text-primary">{format(parseISO(memory.date), 'MMMM do, yyyy')}</h3>
                      <div className="flex items-center gap-2">
                        {reflectionsMap[memory.date] && <BookText className="w-5 h-5 text-primary/40" />}
                        <span className="text-4xl">{memory.mood}</span>
                      </div>
                    </div>
                    <p className="text-lg italic text-primary/80 font-headline">"{memory.caption}"</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {view === 'yearly' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {yearMonths.map((month) => (
              <Card key={format(month, 'yyyy-MM')} className="cursor-pointer border-none bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] overflow-hidden group" onClick={() => { setCurrentDate(month); navigateTo('monthly'); }}>
                <CardHeader className="py-4 bg-primary/5"><CardTitle className="text-lg font-headline text-primary">{format(month, 'MMMM')}</CardTitle></CardHeader>
                <CardContent className="p-4"><MiniCalendar monthDate={month} /></CardContent>
              </Card>
            ))}
          </div>
        )}

        {view === 'dashboard' && analytics && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-8 text-center bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] border-none shadow-xl">
              <p className="text-muted-foreground uppercase text-xs font-bold">Total Entries</p>
              <h3 className="text-6xl font-headline text-primary my-4">{analytics.totalEntries}</h3>
              {analytics.topMood && <div className="pt-4 border-t border-primary/5"><span className="text-6xl block mb-2">{analytics.topMood.emoji}</span><p className="text-xl font-bold text-primary">{analytics.topMood.name}</p></div>}
            </Card>
            <Card className="md:col-span-2 p-8 bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] border-none shadow-xl">
              <h3 className="text-2xl font-headline text-primary mb-8">Mood Distribution</h3>
              <div className="space-y-6">
                {analytics.stats.map(stat => (
                  <div key={stat.emoji} className="space-y-2">
                    <div className="flex justify-between text-sm"><div className="flex items-center gap-2"><span>{stat.emoji}</span><span>{stat.name}</span></div><span className="font-bold">{stat.count} days ({Math.round(stat.percentage)}%)</span></div>
                    <Progress value={stat.percentage} className="h-2 bg-primary/10" />
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {view === 'yearly-report' && yearlyReport && (
          <div className="space-y-8 max-w-4xl mx-auto">
            <div className="text-center bg-white/60 dark:bg-black/40 backdrop-blur-md p-10 rounded-[3rem] border-none shadow-xl space-y-4">
              <Award className="w-16 h-16 text-primary mx-auto mb-2" />
              <h2 className="text-4xl font-headline text-primary">{yearlyReport.year} Year in Review</h2>
              <p className="text-xl italic text-primary/80">{yearlyReport.summary}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              <Card className="p-8 bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] text-center space-y-4">
                <Heart className="w-8 h-8 text-primary mx-auto" />
                <h3 className="font-headline text-xl">Most Passionate</h3>
                <p className="text-3xl font-bold text-primary">{yearlyReport.mostLoving?.month || "N/A"}</p>
                <p className="text-sm text-muted-foreground">{yearlyReport.mostLoving?.count || 0} loving moments 😍</p>
              </Card>
              <Card className="p-8 bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] text-center space-y-4">
                <Sun className="w-8 h-8 text-amber-500 mx-auto" />
                <h3 className="font-headline text-xl">Happiest Month</h3>
                <p className="text-3xl font-bold text-primary">{yearlyReport.happiest?.month || "N/A"}</p>
                <p className="text-sm text-muted-foreground">{yearlyReport.happiest?.count || 0} bright days 😊</p>
              </Card>
              <Card className="p-8 bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2rem] text-center space-y-4">
                <Camera className="w-8 h-8 text-accent mx-auto" />
                <h3 className="font-headline text-xl">Total Memories</h3>
                <p className="text-3xl font-bold text-primary">{yearlyReport.totalMemories}</p>
                <p className="text-sm text-muted-foreground">Moments captured in {yearlyReport.year}</p>
              </Card>
            </div>
          </div>
        )}

        {view === 'insights' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            {smartInsights?.map((insight, idx) => (
              <Card key={idx} className="p-8 flex items-start gap-6 bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[2.5rem] border-none shadow-xl animate-fade-in" style={{ animationDelay: `${idx * 150}ms` }}>
                <div className={cn("p-4 rounded-2xl bg-white/50 dark:bg-white/5 flex-shrink-0", insight.color)}>
                  <insight.icon className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-headline text-primary">{insight.title}</h3>
                  <p className="text-muted-foreground leading-relaxed">{insight.description}</p>
                </div>
              </Card>
            ))}
            {!smartInsights && (
              <Card className="md:col-span-2 p-16 text-center bg-white/80 dark:bg-black/40 backdrop-blur-md rounded-[3rem] border-none shadow-xl flex flex-col items-center justify-center space-y-6">
                <div className="relative">
                  <Lightbulb className="w-16 h-16 text-primary/10" />
                  <Sparkles className="w-8 h-8 text-primary absolute -top-2 -right-2 animate-pulse" />
                </div>
                <div className="max-w-md">
                  <h3 className="text-2xl font-headline text-primary mb-2">Analyzing your patterns...</h3>
                  <p className="text-muted-foreground italic font-light">Keep writing your diary to unlock deeper emotional insights. We need a few more entries to find your magic moments. 💖</p>
                </div>
              </Card>
            )}
          </div>
        )}

        {view === 'profile' && (
          <Card className="max-w-md mx-auto border-none shadow-2xl bg-white/80 dark:bg-black/40 backdrop-blur-2xl rounded-[2.5rem] p-8 space-y-8">
            <div className="text-center space-y-4">
              <Avatar className="h-32 w-32 mx-auto border-4 border-primary/20" onClick={() => document.getElementById('p-up')?.click()}>
                <AvatarImage src={profileImage} className="object-cover" /><AvatarFallback>{displayName.charAt(0)}</AvatarFallback>
              </Avatar>
              <input id="p-up" type="file" className="hidden" onChange={handleProfileImageChange} />
              <h3 className="text-2xl font-headline text-primary">{displayName}</h3>
            </div>
            <div className="space-y-4">
              <div className="space-y-2"><Label>Update Name</Label><Input value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></div>
              <Button onClick={handleUpdateName} className="w-full bg-primary rounded-xl h-12">Save Changes</Button>
            </div>
          </Card>
        )}
      </main>

      <MemoryModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} date={selectedDate} existingMemory={selectedDate ? memories[selectedDate] : undefined} onSave={onSaveMemory} onDelete={onDeleteMemory} isEditMode={isEditMode} />
      <Slideshow isOpen={isSlideshowOpen} onClose={() => setIsSlideshowOpen(false)} memories={memoriesList?.filter(m => m.imageData).sort((a,b) => a.date.localeCompare(b.date)) || []} />
    </div>
  );
}
