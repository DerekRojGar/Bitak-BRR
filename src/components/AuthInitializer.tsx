
'use client';

import { useEffect, useRef } from 'react';
import { useFirebase } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';

/**
 * Prepara el entorno local de la base de datos sin conectarse a la nube.
 */
export function AuthInitializer() {
  const { user, firestore } = useFirebase();
  const initializationStarted = useRef(false);

  // Aseguramos que el documento de usuario exista localmente para la lógica de la app
  useEffect(() => {
    if (user && firestore && !initializationStarted.current) {
      initializationStarted.current = true;
      
      const userRef = doc(firestore, 'users', user.uid);
      // setDoc funcionará localmente incluso sin red
      setDoc(userRef, { 
        lastActive: new Date().toISOString(),
        uid: user.uid,
        mode: 'StrictlyLocal'
      }, { merge: true })
      .catch((err) => {
        // En modo offline estricto, los errores de permiso del servidor se ignoran
        // ya que el SDK permite operaciones en la caché local.
        initializationStarted.current = false;
      });
    }
  }, [user, firestore]);

  return null;
}
