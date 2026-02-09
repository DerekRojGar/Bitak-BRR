
"use client"

import { useEffect, useRef } from 'react';
import { useFirebase, initiateAnonymousSignIn } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';

/**
 * Gestiona el inicio de sesión y la preparación del perfil de usuario de forma eficiente.
 */
export function AuthInitializer() {
  const { auth, user, firestore, isUserLoading } = useFirebase();
  const initializedRef = useRef(false);

  // Inicio de sesión anónimo inmediato
  useEffect(() => {
    if (auth && !user && !isUserLoading) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user, isUserLoading]);

  // Preparación ligera del perfil para cumplir con reglas de seguridad
  useEffect(() => {
    if (user && firestore && !initializedRef.current) {
      initializedRef.current = true; // Marcar antes para evitar re-entradas
      
      const userRef = doc(firestore, 'users', user.uid);
      setDoc(userRef, { 
        lastActive: new Date().toISOString(),
        uid: user.uid
      }, { merge: true })
      .catch((err) => {
        console.warn("Auth initialization silent warning:", err);
        initializedRef.current = false; // Reintentar si falla
      });
    }
  }, [user, firestore]);

  return null;
}
