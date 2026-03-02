
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { PlantillaEspecial } from './types';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function usePlantillasStore() {
  const { user, firestore } = useFirebase();

  const plantillasQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'plantillas_especiales');
  }, [firestore, user?.uid]);

  const { data: plantillas, isLoading } = useCollection<PlantillaEspecial>(plantillasQuery);

  const savePlantilla = (type: 'montajes' | 'hojalaterias', content: string) => {
    if (!firestore || !user) return;
    
    const existing = plantillas?.find(p => p.type === type);
    const now = new Date().toISOString();

    if (existing) {
      const docRef = doc(firestore, 'users', user.uid, 'plantillas_especiales', existing.id);
      updateDocumentNonBlocking(docRef, { content, updatedAt: now });
    } else {
      const colRef = collection(firestore, 'users', user.uid, 'plantillas_especiales');
      const newDocRef = doc(colRef);
      const newPlantilla: PlantillaEspecial = {
        id: newDocRef.id,
        type,
        content,
        updatedAt: now
      };

      setDoc(newDocRef, newPlantilla).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: newDocRef.path,
          operation: 'create',
          requestResourceData: newPlantilla
        }));
      });
    }
  };

  return {
    plantillas: plantillas || [],
    savePlantilla,
    isLoaded: !isLoading && !!user
  };
}
