
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ImagePlus, Trash2, Smile, Heart, Check, X, Crop as CropIcon, Sparkles, BookText } from 'lucide-react';
import { Memory } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '@/lib/crop-utils';
import { useFirebase } from '@/firebase';

interface MemoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  date: string | null;
  existingMemory?: Memory;
  onSave: (memory: Omit<Memory, 'ownerId'>) => void;
  onDelete: (date: string) => void;
  isEditMode: boolean;
}

const MOODS = ['😊', '😢', '😍', '😴', '😡'];

const SUGGESTIONS_MAP: Record<string, string[]> = {
  '😊': [
    "A day filled with sunshine and laughter.",
    "Finding beauty in the simplest moments.",
    "Heart full of joy and a soul that's light."
  ],
  '😢': [
    "Sometimes the heart needs to rain to grow.",
    "A quiet moment of reflection and grace.",
    "Honoring the depth of my feelings today."
  ],
  '😍': [
    "Lost in a dream where love is the only language.",
    "Every beat of my heart speaks your name.",
    "Cherishing the magic we create together."
  ],
  '😴': [
    "Resting the soul to dream even bigger.",
    "A peaceful pause in a busy world.",
    "Gentle quietness is its own kind of power."
  ],
  '😡': [
    "Transforming fire into a force for growth.",
    "Finding my strength in the heat of the moment.",
    "Acknowledging the storm before the calm."
  ]
};

const DEFAULT_SUGGESTIONS = [
  "Capturing a moment that will last forever.",
  "Just a beautiful day in our story.",
  "Grateful for this time together."
];

export function MemoryModal({ 
  isOpen, 
  onClose, 
  date, 
  existingMemory, 
  onSave, 
  onDelete,
  isEditMode 
}: MemoryModalProps) {
  const { user } = useFirebase();
  const [caption, setCaption] = useState('');
  const [imageData, setImageData] = useState('');
  const [preview, setPreview] = useState('');
  const [mood, setMood] = useState<string | undefined>(undefined);
  const [reflection, setReflection] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isAnimatingSuggestions, setIsAnimatingSuggestions] = useState(false);

  // Cropper State
  const [isCropping, setIsCropping] = useState(false);
  const [tempImage, setTempImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  useEffect(() => {
    if (isOpen && date && user) {
      if (existingMemory) {
        setCaption(existingMemory.caption || '');
        setImageData(existingMemory.imageData || '');
        setPreview(existingMemory.imageData || '');
        setMood(existingMemory.mood);
      } else {
        setCaption('');
        setImageData('');
        setPreview('');
        setMood(undefined);
      }

      // Load reflection from localStorage
      const reflectionKey = `reflection_${user.uid}_${date}`;
      const savedReflection = localStorage.getItem(reflectionKey);
      setReflection(savedReflection || '');
      
      setIsCropping(false);
      setTempImage(null);
    }
  }, [existingMemory, isOpen, date, user]);

  useEffect(() => {
    if (mood) {
      setIsAnimatingSuggestions(true);
      setSuggestions(SUGGESTIONS_MAP[mood] || DEFAULT_SUGGESTIONS);
      const timer = setTimeout(() => setIsAnimatingSuggestions(false), 500);
      return () => clearTimeout(timer);
    } else {
      setSuggestions([]);
    }
  }, [mood]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setTempImage(result);
        setIsCropping(true);
      };
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = useCallback((_croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleApplyCrop = async () => {
    if (tempImage && croppedAreaPixels) {
      try {
        const croppedImage = await getCroppedImg(tempImage, croppedAreaPixels);
        setImageData(croppedImage);
        setPreview(croppedImage);
        setIsCropping(false);
        setTempImage(null);
      } catch (e) {
        console.error("Error cropping image:", e);
      }
    }
  };

  const handleSave = () => {
    if (date && user) {
      const memoryToSave: any = { 
        date, 
        caption: caption || "", 
        imageData: imageData || "" 
      };
      
      if (mood) {
        memoryToSave.mood = mood;
      }
      
      // Save reflection to localStorage
      const reflectionKey = `reflection_${user.uid}_${date}`;
      if (reflection.trim()) {
        localStorage.setItem(reflectionKey, reflection.trim());
      } else {
        localStorage.removeItem(reflectionKey);
      }
      
      // Emit a custom event to notify MemoryCalendar to refresh reflection icons
      window.dispatchEvent(new Event('reflection-updated'));

      onSave(memoryToSave);
      onClose();
    }
  };

  const handleApplySuggestion = (text: string) => {
    setCaption(text);
  };

  if (!date) return null;

  const formattedDate = format(parseISO(date), 'MMMM do, yyyy');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className={cn(
        "sm:max-w-[550px] w-[95vw] rounded-[2rem] border-none shadow-2xl bg-white/95 dark:bg-black/95 backdrop-blur-md transition-all duration-300 max-h-[90vh] overflow-y-auto p-0",
        isCropping && "sm:max-w-[600px]"
      )}>
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="text-2xl font-headline text-primary text-center">
            {isCropping ? "Perfect Your Photo" : (isEditMode ? "Diary Entry" : "Cherished Moment")}
          </DialogTitle>
          <p className="text-center text-muted-foreground font-light">{formattedDate}</p>
        </DialogHeader>
        
        <div className="px-6 py-4 space-y-6">
          {isCropping ? (
            <div className="space-y-6 animate-fade-in">
              <div className="relative h-[300px] sm:h-[400px] w-full bg-black/5 rounded-2xl overflow-hidden border border-primary/5">
                <Cropper
                  image={tempImage!}
                  crop={crop}
                  zoom={zoom}
                  aspect={4 / 3}
                  onCropChange={setCrop}
                  onCropComplete={onCropComplete}
                  onZoomChange={setZoom}
                />
              </div>
              <div className="space-y-3 px-2">
                <Label className="text-xs text-muted-foreground uppercase tracking-widest flex items-center justify-between">
                  <span>Zoom level</span>
                  <span className="text-primary font-bold">{Math.round(zoom * 100)}%</span>
                </Label>
                <Slider
                  value={[zoom]}
                  min={1}
                  max={3}
                  step={0.1}
                  onValueChange={(val) => setZoom(val[0])}
                  className="py-4"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button 
                  variant="outline" 
                  className="flex-1 rounded-full border-primary/20 h-12"
                  onClick={() => {
                    setIsCropping(false);
                    setTempImage(null);
                  }}
                >
                  <X className="w-4 h-4 mr-2" /> Cancel
                </Button>
                <Button 
                  className="flex-1 rounded-full bg-primary hover:bg-primary/90 h-12 shadow-lg shadow-primary/20"
                  onClick={handleApplyCrop}
                >
                  <Check className="w-4 h-4 mr-2" /> Apply Crop
                </Button>
              </div>
            </div>
          ) : !isEditMode ? (
            <div className="space-y-6 animate-fade-in min-h-[150px] flex flex-col">
              {existingMemory || reflection ? (
                <>
                  <div className="flex flex-col items-center gap-4">
                    {mood && (
                      <div className="text-5xl text-center animate-bounce">
                        {mood}
                      </div>
                    )}
                    
                    {preview && (
                      <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border border-primary/5">
                        <img src={preview} alt="" className="w-full h-full object-cover" />
                      </div>
                    )}

                    <div className="text-center px-4 pt-2">
                      <p className="text-xl font-headline italic text-primary/80 leading-relaxed break-words">
                        "{caption || "A beautiful day in time..."}"
                      </p>
                    </div>

                    {reflection && (
                      <div className="w-full mt-4 p-6 bg-primary/5 rounded-2xl border border-primary/10 animate-fade-in">
                        <div className="flex items-center gap-2 mb-3 text-primary/60 text-xs font-bold uppercase tracking-widest">
                          <BookText className="w-4 h-4" /> Personal Reflection
                        </div>
                        <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap italic">
                          {reflection}
                        </p>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center space-y-4 py-8">
                  <Heart className="w-12 h-12 text-primary/20 mx-auto animate-pulse" />
                  <p className="text-muted-foreground italic font-light">
                    This day is still a blank page in your love story.
                  </p>
                  <p className="text-xs text-primary/60 uppercase tracking-widest">
                    Switch to Edit Mode to add a memory or reflection
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label className="text-muted-foreground flex items-center gap-2 text-xs uppercase tracking-wider">
                  <Smile className="w-4 h-4" /> How was your day?
                </Label>
                <div className="flex justify-between gap-1 bg-primary/5 p-2 rounded-2xl">
                  {MOODS.map((m) => (
                    <Button
                      key={m}
                      variant="ghost"
                      className={cn(
                        "text-2xl h-10 w-10 sm:h-12 sm:w-12 rounded-full transition-all duration-300 hover:scale-125 hover:bg-white/80",
                        mood === m ? "bg-white scale-110 shadow-sm border border-primary/10" : "grayscale opacity-50"
                      )}
                      onClick={() => setMood(m === mood ? undefined : m)}
                    >
                      {m}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-muted-foreground flex items-center gap-2 text-xs uppercase tracking-wider">
                  <ImagePlus className="w-4 h-4" /> Capture the moment
                </Label>
                <div 
                  className="relative aspect-[4/3] rounded-2xl border-2 border-dashed border-primary/20 bg-primary/5 flex items-center justify-center overflow-hidden cursor-pointer hover:bg-primary/10 transition-colors group"
                >
                  {preview ? (
                    <>
                      <img src={preview} alt="Preview" className="w-full h-full object-cover animate-fade-in" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 backdrop-blur-[2px]">
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          className="rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTempImage(preview);
                            setIsCropping(true);
                          }}
                        >
                          <CropIcon className="w-4 h-4 mr-2" /> Re-crop
                        </Button>
                        <Button 
                          variant="secondary" 
                          size="sm" 
                          className="rounded-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            document.getElementById('image-upload')?.click();
                          }}
                        >
                          <ImagePlus className="w-4 h-4 mr-2" /> Change Photo
                        </Button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-4" onClick={() => document.getElementById('image-upload')?.click()}>
                      <ImagePlus className="w-10 h-10 mx-auto mb-2 text-primary/40" />
                      <p className="text-sm text-primary/60 font-medium">Click to upload an image</p>
                      <p className="text-[10px] text-muted-foreground mt-1">Photos will be cropped to 4:3</p>
                    </div>
                  )}
                  <input 
                    id="image-upload" 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleFileChange}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="caption" className="text-muted-foreground text-xs uppercase tracking-wider">Short Caption</Label>
                  <Input
                    id="caption"
                    placeholder="What made this day special?"
                    className="rounded-xl focus-visible:ring-primary/50 border-primary/10 h-12"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={100}
                  />
                </div>

                {suggestions.length > 0 && (
                  <div className={cn(
                    "space-y-2 transition-all duration-500",
                    isAnimatingSuggestions ? "opacity-0 translate-y-4" : "opacity-100 translate-y-0"
                  )}>
                    <Label className="text-primary/60 flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-bold">
                      <Sparkles className="w-3 h-3" /> Magic Suggestions
                    </Label>
                    <div className="flex flex-col gap-2">
                      {suggestions.map((s, i) => (
                        <button
                          key={i}
                          onClick={() => handleApplySuggestion(s)}
                          className="text-left text-xs p-3 rounded-xl bg-primary/5 hover:bg-primary/10 border border-primary/10 text-primary/80 transition-all hover:pl-4 active:scale-[0.98]"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2 pt-4 border-t border-primary/5">
                  <Label htmlFor="reflection" className="text-muted-foreground flex items-center gap-2 text-xs uppercase tracking-wider">
                    <BookText className="w-4 h-4" /> Daily Reflection (Diary)
                  </Label>
                  <Textarea
                    id="reflection"
                    placeholder="Write your heart out... How did you truly feel today?"
                    className="resize-none rounded-2xl focus-visible:ring-primary/50 border-primary/10 min-h-[150px] italic leading-relaxed"
                    value={reflection}
                    onChange={(e) => setReflection(e.target.value)}
                  />
                  <p className="text-[10px] text-primary/40 italic">Reflections are saved privately on your device.</p>
                </div>
              </div>
            </>
          )}
        </div>

        {!isCropping && (
          <DialogFooter className="flex flex-row sm:justify-between items-center gap-2 p-6 pt-2 border-t border-primary/5 bg-white/50 sticky bottom-0">
            {isEditMode && (existingMemory || reflection) ? (
              <Button 
                variant="ghost" 
                className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-full h-10 px-3 sm:px-4"
                onClick={() => {
                  if (date && user) {
                    onDelete(date);
                    localStorage.removeItem(`reflection_${user.uid}_${date}`);
                    window.dispatchEvent(new Event('reflection-updated'));
                    onClose();
                  }
                }}
              >
                <Trash2 className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Delete All</span>
              </Button>
            ) : <div />}
            <div className="flex gap-2 ml-auto">
              <Button variant="ghost" onClick={onClose} className="rounded-full text-muted-foreground hover:bg-primary/5 px-3 sm:px-4">
                {isEditMode ? "Cancel" : "Close"}
              </Button>
              {isEditMode && (
                <Button 
                  onClick={handleSave} 
                  className="rounded-full bg-primary hover:bg-primary/90 h-10 px-4 sm:px-6 shadow-lg shadow-primary/20"
                >
                  Save Entry
                </Button>
              )}
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
