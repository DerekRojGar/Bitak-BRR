
"use client"

import { useEffect } from 'react';
import { useFirebase, initiateAnonymousSignIn } from '@/firebase';

/**
 * Componente invisible que asegura que el usuario esté autenticado anónimamente
 * en cuanto la aplicación carga, permitiendo escrituras en Firestore.
 */
export function AuthInitializer() {
  const { auth, user, isUserLoading } = useFirebase();

  useEffect(() => {
    if (auth && !user && !isUserLoading) {
      initiateAnonymousSignIn(auth);
    }
  }, [auth, user, isUserLoading]);

  return null;
}
