
"use client"

import { useFirestore, useUser, useCollection, useMemoFirebase, updateDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { Punto, PuntoStatus } from './types';

export function usePuntosStore() {
  const { firestore } = useFirestore();
  const { user } = useUser();

  // Referencia a la colección específica del usuario
  // Usamos useMemoFirebase para que la referencia sea estable y no cause bucles
  const puntosRef = useMemoFirebase(() => {
    if (!firestore || !user?.uid) return null;
    return collection(firestore, 'users', user.uid, 'puntos_seguimiento');
  }, [firestore, user?.uid]);

  // Consulta ordenada por fecha de última modificación
  const puntosQuery = useMemoFirebase(() => {
    if (!puntosRef) return null;
    return query(puntosRef, orderBy('updatedAt', 'desc'));
  }, [puntosRef]);

  const { data: puntos, isLoading } = useCollection<Punto>(puntosQuery);

  /**
   * Agrega un nuevo punto de seguimiento.
   * Asegura que el ID local coincida con el de Firestore.
   */
  const addPunto = (punto: Punto) => {
    if (!firestore || !user?.uid) {
      console.warn("No se puede agregar el punto: Firestore o Usuario no disponibles");
      return;
    }
    
    const userPuntosRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const docRef = doc(userPuntosRef, punto.id);
    const now = new Date().toISOString();
    
    const puntoFinal: Punto = {
      ...punto,
      createdAt: punto.createdAt || now,
      updatedAt: now
    };
    
    setDocumentNonBlocking(docRef, puntoFinal, { merge: true });
  };

  /**
   * Actualiza el estado de un punto existente.
   */
  const updatePuntoStatus = (id: string, status: PuntoStatus) => {
    if (!firestore || !user?.uid) return;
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
    if (!firestore || !user?.uid) return;
    const userPuntosRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const docRef = doc(userPuntosRef, id);
    deleteDocumentNonBlocking(docRef);
  };

  return { 
    puntos: puntos || [], 
    addPunto, 
    updatePuntoStatus, 
    deletePunto, 
    isLoaded: !isLoading && !!user 
  };
}
