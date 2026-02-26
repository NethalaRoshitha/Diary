"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { X, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Memory } from '@/lib/types';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

interface SlideshowProps {
  isOpen: boolean;
  onClose: () => void;
  memories: Memory[];
}

export function Slideshow({ isOpen, onClose, memories }: SlideshowProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  // Filter memories that actually have images
  const images = memories.filter(m => m.imageData);

  const handleNext = useCallback(() => {
    if (images.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const handlePrev = useCallback(() => {
    if (images.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isOpen && isPlaying && images.length > 1) {
      interval = setInterval(handleNext, 3000);
    }
    return () => clearInterval(interval);
  }, [isOpen, isPlaying, handleNext, images.length]);

  // Reset index when opened
  useEffect(() => {
    if (isOpen) setCurrentIndex(0);
  }, [isOpen]);

  if (!isOpen || images.length === 0) return null;

  const currentMemory = images[currentIndex];

  return (
    <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center animate-fade-in">
      {/* Top Controls */}
      <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-10">
        <div className="text-white/80">
          <p className="font-headline text-2xl text-primary-foreground">
            {format(parseISO(currentMemory.date), 'MMMM do, yyyy')}
          </p>
          <p className="text-sm font-light tracking-widest uppercase opacity-60">
            {currentIndex + 1} / {images.length}
          </p>
        </div>
        <div className="flex gap-2">
           <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsPlaying(!isPlaying)}
            className="text-white hover:bg-white/10 rounded-full h-12 w-12"
          >
            {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-white hover:bg-white/10 rounded-full h-12 w-12"
          >
            <X className="w-8 h-8" />
          </Button>
        </div>
      </div>

      {/* Main Image Container */}
      <div className="relative w-full h-full flex items-center justify-center p-4 sm:p-12 overflow-hidden">
        <div 
          key={currentIndex}
          className="relative max-w-5xl w-full h-full flex flex-col items-center justify-center animate-fade-in transition-all duration-700"
        >
          <img
            src={currentMemory.imageData}
            alt=""
            className="max-w-full max-h-[70vh] object-contain rounded-2xl shadow-2xl border border-white/10"
          />
          <div className="mt-8 text-center max-w-2xl px-4">
             {currentMemory.mood && (
              <span className="text-4xl mb-4 block animate-bounce">
                {currentMemory.mood}
              </span>
            )}
            <p className="text-white text-xl sm:text-2xl font-light italic leading-relaxed font-headline">
              "{currentMemory.caption}"
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Controls */}
      <div className="absolute inset-y-0 left-4 flex items-center">
        <Button
          variant="ghost"
          size="icon"
          onClick={handlePrev}
          className="text-white/40 hover:text-white hover:bg-white/10 rounded-full h-16 w-16"
        >
          <ChevronLeft className="w-10 h-10" />
        </Button>
      </div>
      <div className="absolute inset-y-0 right-4 flex items-center">
        <Button
          variant="ghost"
          size="icon"
          onClick={handleNext}
          className="text-white/40 hover:text-white hover:bg-white/10 rounded-full h-16 w-16"
        >
          <ChevronRight className="w-10 h-10" />
        </Button>
      </div>

      {/* Progress Bar */}
      {isPlaying && images.length > 1 && (
        <div className="absolute bottom-0 left-0 h-1 bg-primary animate-[progress_3s_linear_infinite]" style={{ width: '100%' }} />
      )}

      <style jsx global>{`
        @keyframes progress {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  );
}
