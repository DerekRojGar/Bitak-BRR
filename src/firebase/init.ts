'use client';

import { firebaseConfig } from '@/firebase/config';
import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager, 
  Firestore,
  disableNetwork
} from 'firebase/firestore';

/**
 * Singleton-based SDK retrieval to avoid double initialization errors.
 */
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
        
        // CRITICAL: Modo estrictamente local para privacidad total
        disableNetwork(firestore);
        
        globalObj._firestoreInstance = firestore;
      } catch (e) {
        // En caso de error (ej: ya inicializado), recuperamos la instancia estándar
        firestore = getFirestore(firebaseApp);
        globalObj._firestoreInstance = firestore;
      }
    } else {
      firestore = globalObj._firestoreInstance;
    }
  } else {
    // En el servidor (SSR) devolvemos una instancia básica
    firestore = getFirestore(firebaseApp);
  }

  return {
    firebaseApp,
    auth,
    firestore: firestore
  };
}

/**
 * Main entry point for Firebase initialization on the client.
 */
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
