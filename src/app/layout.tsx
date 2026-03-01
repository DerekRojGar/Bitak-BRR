
import type { Metadata, Viewport } from 'next';
import './globals.css';
import Navigation from '@/components/Navigation';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { AuthInitializer } from '@/components/AuthInitializer';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';
import { AdminProvider } from '@/context/AdminProvider';

export const metadata: Metadata = {
  title: 'Benigno Rojas - Control de Minutas',
  description: 'Control de puntos de seguimiento y reportes de turno.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Bitacora BR',
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#3F51B5',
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
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
      </head>
      <body className="font-body antialiased selection:bg-primary/20 bg-background text-foreground">
        <AdminProvider>
          <FirebaseClientProvider>
            <AuthInitializer />
            <FirebaseErrorListener />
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
