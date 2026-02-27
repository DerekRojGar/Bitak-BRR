
'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager, 
  Firestore,
  disableNetwork
} from 'firebase/firestore';

// Singleton para asegurar que Firestore se inicialice solo una vez con persistencia local
let firestoreInstance: Firestore | null = null;

export function initializeFirebase() {
  if (!getApps().length) {
    let firebaseApp;
    try {
      firebaseApp = initializeApp();
    } catch (e) {
      firebaseApp = initializeApp(firebaseConfig);
    }

    return getSdks(firebaseApp);
  }

  return getSdks(getApp());
}

export function getSdks(firebaseApp: FirebaseApp) {
  const auth = getAuth(firebaseApp);
  
  if (typeof window !== "undefined") {
    const globalObj = window as any;
    
    if (!globalObj._firestoreInstance) {
      try {
        // Inicializamos Firestore con caché persistente para almacenamiento local en el dispositivo
        const db = initializeFirestore(firebaseApp, {
          localCache: persistentLocalCache({ 
            tabManager: persistentMultipleTabManager() 
          })
        });
        
        // CRITICAL: Desactivamos la red para que NADA se guarde en la nube
        // Toda la información será estrictamente local en el dispositivo.
        disableNetwork(db);
        
        globalObj._firestoreInstance = db;
      } catch (e) {
        globalObj._firestoreInstance = getFirestore(firebaseApp);
      }
    }
    firestoreInstance = globalObj._firestoreInstance;
  } else {
    firestoreInstance = getFirestore(firebaseApp);
  }

  return {
    firebaseApp,
    auth,
    firestore: firestoreInstance as Firestore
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
