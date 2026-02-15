"use client";

import { useEffect, useRef } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import { useToast } from '@/hooks/use-toast';

export function PuntoNotifier() {
  const { puntos, isLoaded } = usePuntosStore();
  const { toast } = useToast();
  const audioRef = useRef<HTMLAudioElement | null>(null);
  
  // Ref to store previous punto IDs to detect new ones.
  const prevPuntoIds = useRef(new Set(puntos.map(p => p.id)));
  
  // Ref to prevent notification on initial load
  const isInitialLoad = useRef(true);

  useEffect(() => {
    // Create audio element on the client-side once
    if (typeof window !== 'undefined' && !audioRef.current) {
      // Using a reliable, free-to-use sound in MP3 format for better compatibility
      audioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.mp3');
      audioRef.current.load();
    }
    
    // Wait until the store is fully loaded
    if (!isLoaded) {
      return;
    }
    
    // On the very first load after `isLoaded` becomes true, we set the initial state and do nothing else.
    if (isInitialLoad.current) {
      prevPuntoIds.current = new Set(puntos.map(p => p.id));
      isInitialLoad.current = false;
      return;
    }

    const currentPuntoIds = new Set(puntos.map(p => p.id));
    
    const newPuntos = puntos.filter(p => !prevPuntoIds.current.has(p.id));

    if (newPuntos.length > 0) {
      // Play sound only once, even if multiple points are added in the same batch
      const playPromise = audioRef.current?.play();
      if (playPromise !== undefined) {
          playPromise.catch(error => {
          // Autoplay was prevented.
          console.error("Audio playback failed:", error);
        });
      }

      // Show a toast for each new point
      newPuntos.forEach(newPunto => {
        toast({
          title: "Nuevo Punto de Seguimiento",
          description: `"${newPunto.description.substring(0, 40)}${newPunto.description.length > 40 ? '...' : ''}" por ${newPunto.createdBy}`,
        });
      });
    }
    
    // Update the set of IDs for the next render
    prevPuntoIds.current = currentPuntoIds;

  }, [puntos, isLoaded, toast]);

  // This component does not render anything to the DOM
  return null;
}
