
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { EquipoMovilRecord, EquipoMovilEntry } from './types';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function useEquiposStore() {
  const { user, firestore } = useFirebase();

  const equiposQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'equipos_moviles');
  }, [firestore, user?.uid]);

  const { data: records, isLoading } = useCollection<EquipoMovilRecord>(equiposQuery);

  const saveEquipos = (month: string, nave: string, data: Record<string, EquipoMovilEntry>, notes?: string) => {
    if (!firestore || !user) return;
    
    const existingRecord = records?.find(r => r.month === month && r.nave === nave);
    const now = new Date().toISOString();

    const recordData = { data, notes, updatedAt: now };

    if (existingRecord) {
      const docRef = doc(firestore, 'users', user.uid, 'equipos_moviles', existingRecord.id);
      updateDocumentNonBlocking(docRef, recordData);
    } else {
      const colRef = collection(firestore, 'users', user.uid, 'equipos_moviles');
      const newDocRef = doc(colRef);
      const newRecord: EquipoMovilRecord = {
        id: newDocRef.id,
        month,
        nave,
        ...recordData
      };

      setDoc(newDocRef, newRecord).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: newDocRef.path,
          operation: 'create',
          requestResourceData: newRecord
        }));
      });
    }
  };

  return {
    records: records || [],
    saveEquipos,
    isLoaded: !isLoading && !!user
  };
}
