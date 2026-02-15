"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, setDoc } from 'firebase/firestore';
import { Punto, PuntoStatus } from './types';
import { updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function usePuntosStore() {
  const { user, firestore } = useFirebase();

  const puntosQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'puntos_seguimiento'),
      orderBy('updatedAt', 'desc')
    );
  }, [firestore, user?.uid]);

  const { data: puntos, isLoading } = useCollection<Punto>(puntosQuery);

  const addPunto = (puntoData: Omit<Punto, 'id' | 'createdAt' | 'updatedAt' | 'closedAt' | 'closingComment' | 'closedBy'>) => {
    if (!firestore || !user) return;
    
    const colRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const newDocRef = doc(colRef);
    const now = new Date().toISOString();
    
    const punto: Punto = {
      ...puntoData,
      id: newDocRef.id,
      createdAt: now,
      updatedAt: now,
    } as Punto;

    setDoc(newDocRef, punto).catch(err => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: newDocRef.path,
        operation: 'create',
        requestResourceData: punto
      }));
    });
  };

  const updatePuntoStatus = (id: string, status: PuntoStatus, closingComment?: string, closedBy?: string) => {
    if (!firestore || !user) return;
    const docRef = doc(firestore, 'users', user.uid, 'puntos_seguimiento', id);
    
    const updateData: any = { 
      status, 
      updatedAt: new Date().toISOString()
    };

    if (status === 'Closed') {
      updateData.closedAt = new Date().toISOString();
      if (closingComment && closingComment.trim()) {
        updateData.closingComment = closingComment;
      }
      if (closedBy && closedBy.trim()) {
        updateData.closedBy = closedBy;
      }
    } else {
      updateData.closedAt = null;
      updateData.closingComment = null;
      updateData.closedBy = null;
    }
    
    updateDocumentNonBlocking(docRef, updateData);
  };

  const deletePunto = (id: string) => {
    if (!firestore || !user) return;
    const docRef = doc(firestore, 'users', user.uid, 'puntos_seguimiento', id);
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
