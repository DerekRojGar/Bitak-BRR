
"use client"

import { useFirestore, useUser, useCollection, useMemoFirebase, updateDocumentNonBlocking, setDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { collection, doc, query, orderBy } from 'firebase/firestore';
import { Punto, PuntoStatus } from './types';

export function usePuntosStore() {
  const { firestore } = useFirestore();
  const { user } = useUser();

  const puntosRef = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'puntos_seguimiento');
  }, [firestore, user]);

  const puntosQuery = useMemoFirebase(() => {
    if (!puntosRef) return null;
    return query(puntosRef, orderBy('createdAt', 'desc'));
  }, [puntosRef]);

  const { data: puntos, isLoading } = useCollection<Punto>(puntosQuery);

  const addPunto = (punto: Punto) => {
    if (!puntosRef) return;
    const docRef = doc(puntosRef, punto.id);
    // Usamos setDocumentNonBlocking para que el ID del documento en Firestore
    // coincida exactamente con el id del objeto punto, cumpliendo las reglas de seguridad.
    setDocumentNonBlocking(docRef, punto, { merge: true });
  };

  const updatePuntoStatus = (id: string, status: PuntoStatus) => {
    if (!puntosRef) return;
    const docRef = doc(puntosRef, id);
    updateDocumentNonBlocking(docRef, { 
      status, 
      updatedAt: new Date().toISOString(),
      closedAt: status === 'Closed' ? new Date().toISOString() : null
    });
  };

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
