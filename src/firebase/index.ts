'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, Firestore } from 'firebase/firestore';

// IMPORTANT: DO NOT MODIFY THIS FUNCTION
export function initializeFirebase() {
  if (!getApps().length) {
    let firebaseApp;
    try {
      firebaseApp = initializeApp();
    } catch (e) {
      if (process.env.NODE_ENV === "production") {
        console.warn('Automatic initialization failed. Falling back to firebase config object.', e);
      }
      firebaseApp = initializeApp(firebaseConfig);
    }

    return getSdks(firebaseApp);
  }

  return getSdks(getApp());
}

export function getSdks(firebaseApp: FirebaseApp) {
  const auth = getAuth(firebaseApp);
  let firestore: Firestore;
  
  // En Next.js (especialmente en desarrollo), los módulos pueden recargarse.
  // Usamos una referencia global en el objeto window para asegurar que Firestore
  // se inicialice con persistencia solo una vez por sesión del navegador.
  if (typeof window !== "undefined") {
    const globalObj = window as any;
    
    if (!globalObj._firestoreInstance) {
      try {
        // Intentamos inicializar con caché persistente para soporte offline (PWA)
        globalObj._firestoreInstance = initializeFirestore(firebaseApp, {
          localCache: persistentLocalCache({ 
            tabManager: persistentMultipleTabManager() 
          })
        });
      } catch (e) {
        // Si falla porque ya se llamó a getFirestore() en algún otro lugar, 
        // simplemente recuperamos la instancia por defecto.
        globalObj._firestoreInstance = getFirestore(firebaseApp);
      }
    }
    firestore = globalObj._firestoreInstance;
  } else {
    // Fallback para entornos donde no hay window (SSR)
    firestore = getFirestore(firebaseApp);
  }

  return {
    firebaseApp,
    auth,
    firestore
  };
}

export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
