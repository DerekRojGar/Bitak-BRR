
import type {Metadata} from 'next';
import './globals.css';
import Navigation from '@/components/Navigation';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { AuthInitializer } from '@/components/AuthInitializer';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
import { AdminProvider } from '@/context/AdminProvider';

export const metadata: Metadata = {
  title: 'Bitacora Gerencia - Control de Minutas',
  description: 'Control de puntos de seguimiento y reportes de turno.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0" />
      </head>
      <body className="font-body antialiased selection:bg-primary/20 bg-background text-foreground">
        <AdminProvider>
          <FirebaseClientProvider>
            <FirebaseErrorListener />
            <AuthInitializer />
            <main className="min-h-screen pb-20 overflow-x-hidden">
              {children}
            </main>
            <Navigation />
            <Toaster />
          </FirebaseClientProvider>
        </AdminProvider>
      </body>
    </html>
  );
}
