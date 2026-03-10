
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, setDoc } from 'firebase/firestore';
import { Punto, PuntoStatus, FollowUp } from './types';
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

  const addPunto = (puntoData: Omit<Punto, 'id' | 'createdAt' | 'updatedAt' | 'closedAt' | 'closingComment' | 'closedBy' | 'followUps' | 'approvedBy'>) => {
    if (!firestore || !user) return;
    
    const colRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const newDocRef = doc(colRef);
    const now = new Date().toISOString();
    
    // Limpiamos los datos para asegurar que no haya 'undefined' que rompan Firestore
    const cleanedData = JSON.parse(JSON.stringify(puntoData));
    
    const punto: Punto = {
      ...cleanedData,
      id: newDocRef.id,
      createdAt: now,
      updatedAt: now,
      followUps: []
    } as Punto;

    setDoc(newDocRef, punto).catch(err => {
      console.error("Local Save Error:", err);
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: newDocRef.path,
        operation: 'create',
        requestResourceData: punto
      }));
    });
  };

  const updatePuntoStatus = (id: string, status: PuntoStatus, closingComment?: string, closedBy?: string, approvedBy?: string) => {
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
      if (approvedBy && approvedBy.trim()) {
        updateData.approvedBy = approvedBy;
      }
    } else if (status === 'Pending Approval') {
      if (closingComment && closingComment.trim()) {
        updateData.closingComment = closingComment;
      }
      if (closedBy && closedBy.trim()) {
        updateData.closedBy = closedBy;
      }
      updateData.closedAt = null;
      updateData.approvedBy = null;
    } else {
      updateData.closedAt = null;
      updateData.closingComment = null;
      updateData.closedBy = null;
      updateData.approvedBy = null;
    }
    
    updateDocumentNonBlocking(docRef, updateData);
  };
  
  const updatePuntoDescription = (id: string, description: string) => {
    if (!firestore || !user) return;
    const docRef = doc(firestore, 'users', user.uid, 'puntos_seguimiento', id);
    const updateData = {
      description,
      updatedAt: new Date().toISOString(),
    };
    updateDocumentNonBlocking(docRef, updateData);
  };

  const addFollowUp = (puntoId: string, followUpData: Omit<FollowUp, 'createdAt'>) => {
    if (!firestore || !user || !puntos) return;
    
    const punto = puntos.find(p => p.id === puntoId);
    if (!punto) return;

    const docRef = doc(firestore, 'users', user.uid, 'puntos_seguimiento', puntoId);
    const now = new Date().toISOString();

    const newFollowUp: FollowUp = {
      ...followUpData,
      createdAt: now
    };

    const currentFollowUps = punto.followUps || [];

    const updateData = {
        followUps: [...currentFollowUps, newFollowUp],
        updatedAt: now
    };
    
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
    updatePuntoDescription,
    deletePunto,
    addFollowUp,
    isLoaded: !isLoading && !!user
  };
}
