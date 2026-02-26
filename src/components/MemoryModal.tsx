
"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { ImagePlus, Trash2, Smile, Heart, Check, X, Crop as CropIcon } from 'lucide-react';
import { Memory } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '@/lib/crop-utils';
import { ScrollArea } from '@/components/ui/scroll-area';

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

  // Cropper State
  const [isCropping, setIsCropping] = useState(false);
  const [tempImage, setTempImage] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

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
    setIsCropping(false);
    setTempImage(null);
  }, [existingMemory, isOpen]);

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
      <DialogContent className={cn(
        "sm:max-w-[500px] w-[95vw] rounded-[2rem] border-none shadow-2xl bg-white/95 backdrop-blur-md transition-all duration-300 max-h-[90vh] flex flex-col p-0 overflow-hidden",
        isCropping && "sm:max-w-[600px]"
      )}>
        <DialogHeader className="p-6 pb-2">
          <DialogTitle className="text-2xl font-headline text-primary text-center">
            {isCropping ? "Perfect Your Photo" : (isEditMode ? "Edit Memory" : "Cherished Moment")}
          </DialogTitle>
          <p className="text-center text-muted-foreground font-light">{formattedDate}</p>
        </DialogHeader>
        
        <ScrollArea className="flex-1 px-6">
          <div className="grid gap-4 py-4">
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
              <div className="space-y-6 animate-fade-in min-h-[150px] flex flex-col justify-center">
                {existingMemory ? (
                  <>
                    {mood && (
                      <div className="text-5xl text-center animate-bounce mb-2">
                        {mood}
                      </div>
                    )}
                    
                    {preview ? (
                      <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-xl border border-primary/5">
                        <img src={preview} alt="" className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="p-8 text-center bg-primary/5 rounded-2xl border border-dashed border-primary/10">
                        <p className="text-muted-foreground italic">No photo shared for this day yet.</p>
                      </div>
                    )}

                    <div className="text-center px-4 pt-2">
                      <p className="text-xl font-headline italic text-primary/80 leading-relaxed break-words">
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

                <div className="space-y-2 pb-2">
                  <Label htmlFor="caption" className="text-muted-foreground text-xs uppercase tracking-wider">Short Caption</Label>
                  <Textarea
                    id="caption"
                    placeholder="What made this day special?"
                    className="resize-none rounded-2xl focus-visible:ring-primary/50 border-primary/10 min-h-[100px]"
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    maxLength={100}
                  />
                </div>
              </>
            )}
          </div>
        </ScrollArea>

        {!isCropping && (
          <DialogFooter className="flex flex-row sm:justify-between items-center gap-2 p-6 pt-2 border-t border-primary/5 bg-white/50">
            {isEditMode && existingMemory ? (
              <Button 
                variant="ghost" 
                className="text-destructive hover:text-destructive hover:bg-destructive/10 rounded-full h-10 px-3 sm:px-4"
                onClick={() => {
                  onDelete(date);
                  onClose();
                }}
              >
                <Trash2 className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Delete</span>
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
                  Save Memory
                </Button>
              )}
            </div>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
