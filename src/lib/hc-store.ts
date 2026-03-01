
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc } from 'firebase/firestore';
import { HeadcountRecord, HeadcountEntry } from './types';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function useHeadcountStore() {
  const { user, firestore } = useFirebase();

  const hcQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'headcount');
  }, [firestore, user?.uid]);

  const { data: records, isLoading } = useCollection<HeadcountRecord>(hcQuery);

  const saveHeadcount = (month: string, nave: string, data: Record<string, HeadcountEntry>, notes?: string) => {
    if (!firestore || !user) return;
    
    const existingRecord = records?.find(r => r.month === month && r.nave === nave);
    const now = new Date().toISOString();

    const recordData = { data, notes, updatedAt: now };

    if (existingRecord) {
      const docRef = doc(firestore, 'users', user.uid, 'headcount', existingRecord.id);
      updateDocumentNonBlocking(docRef, recordData);
    } else {
      const colRef = collection(firestore, 'users', user.uid, 'headcount');
      const newDocRef = doc(colRef);
      const newRecord: HeadcountRecord = {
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
    saveHeadcount,
    isLoaded: !isLoading && !!user
  };
}
