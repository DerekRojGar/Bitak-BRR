
"use client"

import { useFirestore, useUser, useCollection, useMemoFirebase, updateDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { Punto, PuntoStatus } from './types';

export function usePuntosStore() {
  const { firestore } = useFirestore();
  const { user } = useUser();

  // Referencia a la colección específica del usuario
  const puntosRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'puntos_seguimiento');
  }, [firestore, user]);

  // Consulta ordenada por fecha de última modificación para ver lo más reciente primero
  const puntosQuery = useMemoFirebase(() => {
    if (!puntosRef) return null;
    return query(puntosRef, orderBy('updatedAt', 'desc'));
  }, [puntosRef]);

  const { data: puntos, isLoading } = useCollection<Punto>(puntosQuery);

  /**
   * Agrega un nuevo punto de seguimiento.
   * Asegura que el ID local coincida con el de Firestore y establece fechas iniciales.
   */
  const addPunto = (punto: Punto) => {
    if (!firestore || !user) return;
    
    // Obtenemos la referencia directamente para asegurar que tenemos el UID más reciente
    const userPuntosRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const docRef = doc(userPuntosRef, punto.id);
    const now = new Date().toISOString();
    
    const puntoFinal: Punto = {
      ...punto,
      createdAt: punto.createdAt || now,
      updatedAt: now // Siempre establecemos updatedAt al crear
    };
    
    setDocumentNonBlocking(docRef, puntoFinal, { merge: true });
  };

  /**
   * Actualiza el estado de un punto existente.
   * Actualiza automáticamente la fecha de últimos cambios sin tocar la de creación.
   */
  const updatePuntoStatus = (id: string, status: PuntoStatus) => {
    if (!firestore || !user) return;
    const userPuntosRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const docRef = doc(userPuntosRef, id);
    const now = new Date().toISOString();
    
    updateDocumentNonBlocking(docRef, { 
      status, 
      updatedAt: now,
      closedAt: status === 'Closed' ? now : null
    });
  };

  /**
   * Elimina un punto de seguimiento.
   */
  const deletePunto = (id: string) => {
    if (!firestore || !user) return;
    const userPuntosRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const docRef = doc(userPuntosRef, id);
    deleteDocumentNonBlocking(docRef);
  };

  return { 
    puntos: puntos || [], 
    addPunto, 
    updatePuntoStatus, 
    deletePunto, 
    isLoaded: !isLoading 
  };
}
