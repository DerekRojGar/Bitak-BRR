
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

  // Consulta ordenada para visualización consistente
  const puntosQuery = useMemoFirebase(() => {
    if (!puntosRef) return null;
    return query(puntosRef, orderBy('createdAt', 'desc'));
  }, [puntosRef]);

  const { data: puntos, isLoading } = useCollection<Punto>(puntosQuery);

  /**
   * Agrega un nuevo punto de seguimiento.
   * Utiliza setDocumentNonBlocking para asegurar que el ID local coincida con el de Firestore.
   */
  const addPunto = (punto: Punto) => {
    if (!puntosRef || !firestore) return;
    const docRef = doc(puntosRef, punto.id);
    setDocumentNonBlocking(docRef, punto, { merge: true });
  };

  /**
   * Actualiza el estado de un punto existente.
   */
  const updatePuntoStatus = (id: string, status: PuntoStatus) => {
    if (!puntosRef) return;
    const docRef = doc(puntosRef, id);
    updateDocumentNonBlocking(docRef, { 
      status, 
      updatedAt: new Date().toISOString(),
      closedAt: status === 'Closed' ? new Date().toISOString() : null
    });
  };

  /**
   * Elimina un punto de seguimiento.
   */
  const deletePunto = (id: string) => {
    if (!puntosRef) return;
    const docRef = doc(puntosRef, id);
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
