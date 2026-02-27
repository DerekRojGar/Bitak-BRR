
'use client';
import { Auth } from 'firebase/auth';

/** 
 * En modo Estrictamente Local, las funciones de login son mocks 
 * ya que la identidad se gestiona mediante LocalStorage.
 */
export function initiateAnonymousSignIn(authInstance: Auth): void {
  console.log('Modo Local: Identidad gestionada por dispositivo.');
}

export function initiateEmailSignUp(authInstance: Auth, email: string, password: string): void {
  console.warn('Registro en la nube desactivado por requerimiento de privacidad local.');
}

export function initiateEmailSignIn(authInstance: Auth, email: string, password: string): void {
  console.warn('Inicio de sesión en la nube desactivado por requerimiento de privacidad local.');
}
