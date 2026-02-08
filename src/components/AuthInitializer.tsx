
"use client"

import { useEffect } from 'react';
import { useFirebase, initiateAnonymousSignIn } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';

/**
 * Componente invisible que asegura que el usuario esté autenticado anónimamente
 * y que su documento raíz en Firestore exista, permitiendo operaciones en subcolecciones.
 */
export function AuthInitializer() {
  const { auth, user, firestore, isUserLoading } = useFirebase();

  // Iniciar sesión anónima si no hay usuario
  useEffect(() => {
    if (auth && !user && !isUserLoading) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user, isUserLoading]);

  // Asegurar la existencia del documento del usuario en Firestore
  useEffect(() => {
    if (user && firestore) {
      const userRef = doc(firestore, 'users', user.uid);
      // Realizamos un setDoc ligero para "reclamar" el espacio del usuario
      setDoc(userRef, { 
        lastActive: new Date().toISOString(),
        uid: user.uid,
        isAnonymous: user.isAnonymous
      }, { merge: true }).catch(() => {
        // Fallo silencioso: si las reglas fallan aquí, las subcolecciones podrían seguir funcionando
      });
    }
  }, [user, firestore]);

  return null;
}
