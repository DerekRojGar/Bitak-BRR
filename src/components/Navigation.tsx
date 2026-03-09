
"use client"

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  ListTodo, 
  ClipboardList, 
  PlusCircle, 
  Lock, 
  Users, 
  BarChart3, 
  Briefcase, 
  Construction, 
  Truck,
  Route,
  Archive,
  List
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdmin } from '@/context/AdminProvider';

const navItems = [
  { label: 'Bitácora', href: '/', icon: LayoutDashboard },
  { label: 'Listado', href: '/listado', icon: List },
  { label: 'Ausente', href: '/operativo', icon: Users },
  { label: 'HC', href: '/hc', icon: Briefcase },
  { label: 'Equipos', href: '/equipos', icon: Truck },
  { label: 'Tramos', href: '/tramos', icon: Route },
  { label: 'Especiales', href: '/especiales', icon: Construction },
  { label: 'KPIs', href: '/kpis', icon: BarChart3 },
  { label: 'Reporte', href: '/report', icon: ClipboardList },
  { label: 'Backup', href: '/backup', icon: Archive },
];

const adminNavItem = { label: 'Admin', href: '/admin', icon: Lock };
const newNavItem = { label: 'Nuevo', href: '/puntos/new', icon: PlusCircle };

export default function Navigation() {
  const pathname = usePathname();
  const { isAdmin } = useAdmin();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  // Modificar la lista de items para insertar "Nuevo" en el centro en móviles
  const mobileNavItems = [...navItems];
  const middleIndex = Math.ceil(mobileNavItems.length / 2);
  mobileNavItems.splice(middleIndex, 0, newNavItem);

  const allNavItems = [...navItems, newNavItem];
  if (!isAdmin) {
    allNavItems.push(adminNavItem);
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t h-16 flex items-center justify-around px-2 shadow-lg md:max-w-md md:mx-auto md:rounded-t-2xl overflow-x-auto">
      {allNavItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        
        // Estilo especial para el botón "Nuevo"
        if (item.href === '/puntos/new') {
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center -translate-y-4 text-white bg-primary rounded-full h-16 w-16 shadow-xl border-4 border-background transition-transform active:scale-90"
              )}
            >
              <Icon className="h-6 w-6" />
              <span className="text-[8px] uppercase font-bold tracking-tight text-center">{item.label}</span>
            </Link>
          )
        }
        
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center justify-center space-y-1 min-w-[56px] h-full transition-colors",
              isActive ? "text-primary font-semibold" : "text-muted-foreground hover:text-primary"
            )}
          >
            <Icon className={cn("h-5 w-5", isActive && "scale-110")} />
            <span className="text-[8px] uppercase font-bold tracking-tight text-center">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
