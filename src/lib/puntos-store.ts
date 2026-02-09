
"use client"

import { useFirestore, useUser, useCollection, useMemoFirebase, setDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { Punto, PuntoStatus } from './types';
import { useMemo } from 'react';

/**
 * Hook centralizado y estable para gestionar puntos de seguimiento en tiempo real.
 */
export function usePuntosStore() {
  const { firestore, user } = useUser();

  // Referencia a la colección del usuario - Solo cambia si el UID cambia
  const puntosRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return collection(firestore, 'users', user.uid, 'puntos_seguimiento');
  }, [firestore, user?.uid]);

  // Consulta estable ordenada por fecha de actualización
  const puntosQuery = useMemoFirebase(() => {
    if (!puntosRef) return null;
    return query(puntosRef, orderBy('updatedAt', 'desc'));
  }, [puntosRef]);

  const { data: puntos, isLoading } = useCollection<Punto>(puntosQuery);

  /**
   * Agrega un nuevo punto de seguimiento.
   * Utiliza el ID proporcionado o genera uno nuevo si es necesario.
   */
  const addPunto = (punto: Punto) => {
    if (!firestore || !user?.uid) return;
    
    const docRef = doc(firestore, 'users', user.uid, 'puntos_seguimiento', punto.id);
    const now = new Date().toISOString();
    
    const puntoFinal: Punto = {
      ...punto,
      createdAt: punto.createdAt || now,
      updatedAt: now
    };
    
    setDocumentNonBlocking(docRef, puntoFinal, { merge: true });
  };

  /**
   * Actualiza el estado de un punto existente sin tocar la fecha de creación.
   */
  const updatePuntoStatus = (id: string, status: PuntoStatus) => {
    if (!firestore || !user?.uid) return;
    const docRef = doc(firestore, 'users', user.uid, 'puntos_seguimiento', id);
    const now = new Date().toISOString();
    
    updateDocumentNonBlocking(docRef, { 
      status, 
      updatedAt: now,
      closedAt: status === 'Closed' ? now : null
    });
  };

  /**
   * Elimina un punto de seguimiento permanentemente.
   */
  const deletePunto = (id: string) => {
    if (!firestore || !user?.uid) return;
    const docRef = doc(firestore, 'users', user.uid, 'puntos_seguimiento', id);
    deleteDocumentNonBlocking(docRef);
  };

  return useMemo(() => ({ 
    puntos: puntos || [], 
    addPunto, 
    updatePuntoStatus, 
    deletePunto, 
    isLoaded: !isLoading && !!user 
  }), [puntos, isLoading, user]);
}
