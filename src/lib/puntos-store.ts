"use client"

import { useState, useEffect } from 'react';
import { Punto, PuntoStatus } from './types';

const STORAGE_KEY = 'puntofijo_puntos';

export function usePuntosStore() {
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setPuntos(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse puntos", e);
      }
    }
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(puntos));
    }
  }, [puntos, isLoaded]);

  const addPunto = (punto: Punto) => {
    setPuntos(prev => [punto, ...prev]);
  };

  const updatePuntoStatus = (id: string, status: PuntoStatus) => {
    setPuntos(prev => prev.map(p => {
      if (p.id === id) {
        return { 
          ...p, 
          status, 
          closedAt: status === 'Closed' ? new Date().toISOString() : undefined 
        };
      }
      return p;
    }));
  };

  const deletePunto = (id: string) => {
    setPuntos(prev => prev.filter(p => p.id !== id));
  };

  return { puntos, addPunto, updatePuntoStatus, deletePunto, isLoaded };
}