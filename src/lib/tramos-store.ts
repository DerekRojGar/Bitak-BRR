
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { TramoRecord, TramoArea } from './types';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function useTramosStore() {
  const { user, firestore } = useFirebase();

  const tramosQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'tramos');
  }, [firestore, user?.uid]);

  const { data: records, isLoading } = useCollection<TramoRecord>(tramosQuery);

  const saveTramos = (nave: string, areas: TramoArea[]) => {
    if (!firestore || !user) return;
    
    const existingRecord = records?.find(r => r.nave === nave);
    const now = new Date().toISOString();

    const recordData = { areas, updatedAt: now };

    if (existingRecord) {
      const docRef = doc(firestore, 'users', user.uid, 'tramos', existingRecord.id);
      updateDocumentNonBlocking(docRef, recordData);
    } else {
      const colRef = collection(firestore, 'users', user.uid, 'tramos');
      const newDocRef = doc(colRef);
      const newRecord: TramoRecord = {
        id: newDocRef.id,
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
    saveTramos,
    isLoaded: !isLoading && !!user
  };
}
