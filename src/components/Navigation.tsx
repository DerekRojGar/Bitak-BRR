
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
  Route
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAdmin } from '@/context/AdminProvider';

const navItems = [
  { label: 'Bitácora', href: '/', icon: LayoutDashboard },
  { label: 'Ausente', href: '/operativo', icon: Users },
  { label: 'HC', href: '/hc', icon: Briefcase },
  { label: 'Equipos', href: '/equipos', icon: Truck },
  { label: 'Tramos', href: '/tramos', icon: Route },
  { label: 'Especiales', href: '/especiales', icon: Construction },
  { label: 'KPIs', href: '/kpis', icon: BarChart3 },
  { label: 'Nuevo', href: '/puntos/new', icon: PlusCircle },
  { label: 'Reporte', href: '/report', icon: ClipboardList },
];

const adminNavItem = { label: 'Admin', href: '/admin', icon: Lock };

export default function Navigation() {
  const pathname = usePathname();
  const { isAdmin } = useAdmin();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  const allNavItems = [...navItems];
  if (!isAdmin) {
    allNavItems.push(adminNavItem);
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t h-16 flex items-center justify-around px-2 shadow-lg md:max-w-md md:mx-auto md:rounded-t-2xl overflow-x-auto">
      {allNavItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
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
