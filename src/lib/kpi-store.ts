
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, query, where } from 'firebase/firestore';
import { KpiLogistica } from './types';
import { updateDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function useKpiStore() {
  const { user, firestore } = useFirebase();

  const kpiQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'users', user.uid, 'kpis');
  }, [firestore, user?.uid]);

  const { data: kpis, isLoading } = useCollection<KpiLogistica>(kpiQuery);

  const updateKpi = (nave: string, data: Partial<Omit<KpiLogistica, 'id' | 'nave'>>) => {
    if (!firestore || !user) return;
    
    const existingKpi = kpis?.find(k => k.nave === nave);
    const now = new Date().toISOString();

    if (existingKpi) {
      const docRef = doc(firestore, 'users', user.uid, 'kpis', existingKpi.id);
      updateDocumentNonBlocking(docRef, { ...data, updatedAt: now });
    } else {
      const colRef = collection(firestore, 'users', user.uid, 'kpis');
      const newDocRef = doc(colRef);
      const newKpi: KpiLogistica = {
        id: newDocRef.id,
        nave,
        verde: data.verde || '',
        amarillo: data.amarillo || '',
        rojo: data.rojo || '',
        updatedAt: now
      };

      setDoc(newDocRef, newKpi).catch(err => {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
          path: newDocRef.path,
          operation: 'create',
          requestResourceData: newKpi
        }));
      });
    }
  };

  return {
    kpis: kpis || [],
    updateKpi,
    isLoaded: !isLoading && !!user
  };
}
