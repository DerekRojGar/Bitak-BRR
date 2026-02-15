
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, setDoc } from 'firebase/firestore';
import { Punto, PuntoStatus } from './types';
import { updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

/**
 * Almacén sincronizado con Firebase Firestore.
 * Proporciona persistencia en la nube y actualizaciones en tiempo real.
 */
export function usePuntosStore() {
  const { user, firestore } = useFirebase();

  // Consulta estable para los puntos del usuario actual
  const puntosQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'puntos_seguimiento'),
      orderBy('updatedAt', 'desc')
    );
  }, [firestore, user?.uid]);

  const { data: puntos, isLoading } = useCollection<Punto>(puntosQuery);

  /**
   * Agrega un nuevo punto a Firestore de forma segura.
   */
  const addPunto = (puntoData: Omit<Punto, 'id' | 'createdAt' | 'updatedAt' | 'closedAt' | 'closingComment'>) => {
    if (!firestore || !user) return;
    
    // Generamos una referencia para obtener un ID válido de Firestore
    const colRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const newDocRef = doc(colRef);
    const now = new Date().toISOString();
    
    // El ID del objeto DEBE coincidir con el ID del documento para las reglas de seguridad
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

  /**
   * Actualiza el estado en Firestore con sincronización optimista.
   */
  const updatePuntoStatus = (id: string, status: PuntoStatus, closingComment?: string) => {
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
    } else {
      // Al reabrir, limpiamos los campos de cierre
      updateData.closedAt = null;
      updateData.closingComment = null;
    }
    
    updateDocumentNonBlocking(docRef, updateData);
  };

  /**
   * Elimina permanentemente de Firestore.
   */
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
