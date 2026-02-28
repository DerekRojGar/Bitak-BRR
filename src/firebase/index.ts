'use client';

/**
 * Central barrel file for Firebase functionality.
 * Exports initialization logic, providers, and specialized hooks.
 * Structure refactored to prevent circular dependencies in Next.js 15.
 */

export * from './init';
export * from './provider';
export * from './client-provider';
export * from './firestore/use-collection';
export * from './firestore/use-doc';
export * from './non-blocking-updates';
export * from './non-blocking-login';
export * from './errors';
export * from './error-emitter';
