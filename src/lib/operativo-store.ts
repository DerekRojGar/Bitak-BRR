
"use client"

import { useFirebase, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc, setDoc, limit } from 'firebase/firestore';
import { RegistroOperativo } from './types';
import { deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

export function useOperativoStore() {
  const { user, firestore } = useFirebase();

  const operativoQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'registros_operativos'),
      orderBy('date', 'desc'),
      limit(50)
    );
  }, [firestore, user?.uid]);

  const { data: registros, isLoading } = useCollection<RegistroOperativo>(operativoQuery);

  const addRegistro = (data: Omit<RegistroOperativo, 'id' | 'createdAt'>) => {
    if (!firestore || !user) return;
    
    const colRef = collection(firestore, 'users', user.uid, 'registros_operativos');
    const newDocRef = doc(colRef);
    const now = new Date().toISOString();
    
    const registro: RegistroOperativo = {
      ...data,
      id: newDocRef.id,
      createdAt: now
    };

    setDoc(newDocRef, registro).catch(err => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: newDocRef.path,
        operation: 'create',
        requestResourceData: registro
      }));
    });
  };

  const deleteRegistro = (id: string) => {
    if (!firestore || !user) return;
    const docRef = doc(firestore, 'users', user.uid, 'registros_operativos', id);
    deleteDocumentNonBlocking(docRef);
  };

  return {
    registros: registros || [],
    addRegistro,
    deleteRegistro,
    isLoaded: !isLoading && !!user
  };
}
