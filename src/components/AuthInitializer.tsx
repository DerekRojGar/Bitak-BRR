
"use client"

import { useEffect, useRef } from 'react';
import { useFirebase, initiateAnonymousSignIn } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';

/**
 * Inicializa la sesión de usuario de forma segura y prepara el entorno de Firestore.
 */
export function AuthInitializer() {
  const { auth, user, firestore, isUserLoading } = useFirebase();
  const initializationStarted = useRef(false);

  // 1. Iniciar sesión anónima si no hay usuario
  useEffect(() => {
    if (auth && !user && !isUserLoading && !initializationStarted.current) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user, isUserLoading]);

  // 2. Crear/Actualizar documento de usuario para asegurar permisos de escritura
  useEffect(() => {
    if (user && firestore && !initializationStarted.current) {
      initializationStarted.current = true;
      
      const userRef = doc(firestore, 'users', user.uid);
      setDoc(userRef, { 
        lastActive: new Date().toISOString(),
        uid: user.uid
      }, { merge: true })
      .catch((err) => {
        console.warn("Error silencioso en inicialización de perfil:", err);
        initializationStarted.current = false;
      });
    }
  }, [user, firestore]);

  return null;
}
