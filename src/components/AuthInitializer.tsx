
"use client"

import { useEffect, useRef } from 'react';
import { useFirebase, initiateAnonymousSignIn } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';

/**
 * Asegura la existencia del documento del usuario en Firestore y gestiona la sesión.
 */
export function AuthInitializer() {
  const { auth, user, firestore, isUserLoading } = useFirebase();
  const initializedRef = useRef(false);

  // Iniciar sesión anónima si no hay usuario
  useEffect(() => {
    if (auth && !user && !isUserLoading) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user, isUserLoading]);

  // Asegurar la existencia del documento del usuario en Firestore
  useEffect(() => {
    if (user && firestore && !initializedRef.current) {
      const userRef = doc(firestore, 'users', user.uid);
      
      // Realizamos un setDoc ligero para asegurar que la ruta sea válida en las reglas de seguridad
      setDoc(userRef, { 
        lastActive: new Date().toISOString(),
        uid: user.uid,
        isAnonymous: user.isAnonymous
      }, { merge: true })
      .then(() => {
        initializedRef.current = true;
      })
      .catch((err) => {
        console.warn("Error al inicializar documento de usuario:", err);
      });
    }
  }, [user, firestore]);

  return null;
}
