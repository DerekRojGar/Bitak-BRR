
"use client"

import { useState, useEffect, useMemo } from 'react';
import { Punto, PuntoStatus } from './types';

/**
 * Almacén local ultra-rápido que utiliza localStorage en lugar de bases de datos externas.
 * Esto elimina problemas de conexión y latencia.
 */
export function usePuntosStore() {
  const [puntos, setPuntos] = useState<Punto[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Cargar datos al iniciar
  useEffect(() => {
    const saved = localStorage.getItem('puntofijo_puntos');
    if (saved) {
      try {
        setPuntos(JSON.parse(saved));
      } catch (e) {
        console.error("Error cargando datos locales", e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Guardar datos cuando cambien
  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('puntofijo_puntos', JSON.stringify(puntos));
    }
  }, [puntos, isLoaded]);

  /**
   * Agrega un nuevo punto de forma instantánea.
   */
  const addPunto = (punto: Punto) => {
    const now = new Date().toISOString();
    const puntoFinal: Punto = {
      ...punto,
      createdAt: punto.createdAt || now,
      updatedAt: now
    };
    
    setPuntos(prev => [puntoFinal, ...prev]);
  };

  /**
   * Actualiza el estado de un punto localmente.
   */
  const updatePuntoStatus = (id: string, status: PuntoStatus) => {
    const now = new Date().toISOString();
    setPuntos(prev => prev.map(p => 
      p.id === id 
        ? { ...p, status, updatedAt: now, closedAt: status === 'Closed' ? now : null } 
        : p
    ));
  };

  /**
   * Elimina un punto permanentemente del almacenamiento local.
   */
  const deletePunto = (id: string) => {
    setPuntos(prev => prev.filter(p => p.id !== id));
  };

  return useMemo(() => ({ 
    puntos, 
    addPunto, 
    updatePuntoStatus, 
    deletePunto, 
    isLoaded 
  }), [puntos, isLoaded]);
}
