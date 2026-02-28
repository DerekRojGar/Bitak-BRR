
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

export function initializeFirebase() {
  let firebaseApp: FirebaseApp;
  
  if (!getApps().length) {
    try {
      firebaseApp = initializeApp(firebaseConfig);
    } catch (e) {
      firebaseApp = getApp();
    }
  } else {
    firebaseApp = getApp();
  }

  return getSdks(firebaseApp);
}

export function getSdks(firebaseApp: FirebaseApp) {
  const auth = getAuth(firebaseApp);
  let firestore: Firestore;
  
  if (typeof window !== "undefined") {
    const globalObj = window as any;
    
    if (!globalObj._firestoreInstance) {
      try {
        // Inicializamos Firestore con caché persistente
        firestore = initializeFirestore(firebaseApp, {
          localCache: persistentLocalCache({ 
            tabManager: persistentMultipleTabManager() 
          })
        });
        
        // CRITICAL: Modo estrictamente local
        disableNetwork(firestore);
        
        globalObj._firestoreInstance = firestore;
      } catch (e) {
        firestore = getFirestore(firebaseApp);
        globalObj._firestoreInstance = firestore;
      }
    } else {
      firestore = globalObj._firestoreInstance;
    }
  } else {
    // En el servidor devolvemos una instancia estándar sin persistencia
    firestore = getFirestore(firebaseApp);
  }

  return {
    firebaseApp,
    auth,
    firestore: firestore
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
