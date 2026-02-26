
"use client";

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { ImagePlus, Trash2, Smile, Heart } from 'lucide-react';
import { Memory } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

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

export function MemoryModal({ 
  isOpen, 
  onClose, 
  date, 
  existingMemory, 
  onSave, 
  onDelete,
  isEditMode 
}: MemoryModalProps) {
  const [caption, setCaption] = useState('');
  const [imageData, setImageData] = useState('');
  const [preview, setPreview] = useState('');
  const [mood, setMood] = useState<string | undefined>(undefined);

  useEffect(() => {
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
  }, [existingMemory, isOpen]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImageData(result);
        setPreview(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    if (date) {
      const memoryToSave: any = { 
        date, 
        caption: caption || "", 
        imageData: imageData || "" 
      };
      
      if (mood) {
        memoryToSave.mood = mood;
      }
      
      onSave(memoryToSave);
      onClose();
    }
  };

  if (!date) return null;

  const formattedDate = format(parseISO(date), 'MMMM do, yyyy');

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[450px] rounded-2xl overflow-hidden border-none shadow-2xl bg-white/95 backdrop-blur-sm">
        <DialogHeader>
          <DialogTitle className="text-2xl font-headline text-primary text-center">
            {isEditMode ? "Edit Memory" : "Cherished Moment"}
          </DialogTitle>
          <p className="text-center text-muted-foreground font-light">{formattedDate}</p>
        </DialogHeader>
        
        <div className="grid gap-6 py-4">
          {!isEditMode ? (
            <div className="space-y-6 animate-fade-in min-h-[150px] flex flex-col justify-center">
              {existingMemory ? (
                <>
                  {mood && (
                    <div className="text-5xl text-center animate-bounce mb-2">
                      {mood}
                    </div>
                  )}
                  
                  {preview ? (
                    <div className="relative aspect-video rounded-2xl overflow-hidden shadow-xl border border-primary/5">
                      <img src={preview} alt="" className="w-full h-full object-cover" />
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-primary/5 rounded-2xl border border-dashed border-primary/10">
                      <p className="text-muted-foreground italic">No photo shared for this day yet.</p>
                    </div>
                  )}

                  <div className="text-center px-4">
                    <p className="text-xl font-headline italic text-primary/80 leading-relaxed">
                      "{caption || "A beautiful day in time..."}"
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-center space-y-4 py-8">
                  <Heart className="w-12 h-12 text-primary/20 mx-auto animate-pulse" />
                  <p className="text-muted-foreground italic font-light">
                    This day is still a blank page in your love story.
                  </p>
                  <p className="text-xs text-primary/60 uppercase tracking-widest">
                    Switch to Edit Mode to add a memory
                  </p>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label className="text-muted-foreground flex items-center gap-2">
                  <Smile className="w-4 h-4" /> How was your day?
                </Label>
                <div className="flex justify-between gap-1">
                  {MOODS.map((m) => (
                    <Button
                      key={m}
                      variant="ghost"
                      className={cn(
                        "text-2xl h-12 w-12 rounded-full transition-all duration-300 hover:scale-125 hover:bg-primary/10",
                        mood === m ? "bg-primary/20 scale-125 border-2 border-primary/20" : "grayscale opacity-50"
                      )}
                      onClick={() => setMood(m === mood ? undefined : m)}
                    >
                      {m}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="image-upload" className="text-muted-foreground flex items-center gap-2">
                  <ImagePlus className="w-4 h-4" /> Capture the moment
                </Label>
                <div 
                  className="relative aspect-video rounded-xl border-2 border-dashed border-primary/20 bg-primary/5 flex items-center justify-center overflow-hidden cursor-pointer hover:bg-primary/10 transition-colors group"
                  onClick={() => document.getElementById('image-upload')?.click()}
                >
                  {preview ? (
                    <>
                      <img src={preview} alt="Preview" className="w-full h-full object-cover animate-fade-in" />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <p className="text-white text-sm font-medium">Change Image</p>
                      </div>
                    </>
                  ) : (
                    <div className="text-center p-4">
                      <ImagePlus className="w-10 h-10 mx-auto mb-2 text-primary/40" />
                      <p className="text-sm text-primary/60">Click to upload an image</p>
                    </div>
                  )}
                  <input 
                    id="image-upload" 
                    type="file" 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handleImageChange}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="caption" className="text-muted-foreground">Short Caption</Label>
                <Textarea
                  id="caption"
                  placeholder="What made this day special?"
                  className="resize-none rounded-xl focus-visible:ring-primary/50"
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  maxLength={100}
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter className="flex sm:justify-between items-center gap-2">
          {isEditMode && existingMemory && (
            <Button 
              variant="ghost" 
              className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-full"
              onClick={() => {
                onDelete(date);
                onClose();
              }}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          )}
          <div className="flex gap-2 ml-auto">
            <Button variant="outline" onClick={onClose} className="rounded-full border-primary/20">
              {isEditMode ? "Cancel" : "Close"}
            </Button>
            {isEditMode && (
              <Button onClick={handleSave} className="rounded-full bg-primary hover:bg-primary/90">
                Save Memory
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
