
"use client"

import { useState, useEffect, useMemo } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import { getCurrentShift, formatShiftLabel } from '@/lib/shift-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, ListTodo, ClipboardList, Clock, ArrowRight, UserCircle, Zap, Loader2 } from 'lucide-react';
import Link from 'next/link';
import PuntoCard from '@/components/PuntoCard';

export default function HomePage() {
  const { puntos, updatePuntoStatus, isLoaded, addFollowUp } = usePuntosStore();
  const [currentShift, setCurrentShift] = useState<number | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    // Realizar todos los cálculos de tiempo en el cliente
    const shift = getCurrentShift();
    setCurrentShift(shift);
    setIsMounted(true);
  }, []);

  const openPuntos = useMemo(() => {
    if (!isMounted) return [];
    return puntos.filter(p => p.status !== 'Closed').slice(0, 3);
  }, [puntos, isMounted]);

  const stats = useMemo(() => {
    if (!isMounted) return { open: 0, progress: 0, closed: 0 };
    return {
      open: puntos.filter(p => p.status === 'Open').length,
      progress: puntos.filter(p => p.status === 'In Progress').length,
      closed: puntos.filter(p => p.status === 'Closed').length,
    };
  }, [puntos, isMounted]);
  
  // Evitar cualquier renderizado dinámico en el servidor para prevenir errores de hidratación
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 md:max-w-md md:mx-auto">
      {/* Top Banner */}
      <div className="bg-primary pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/20 rounded-full translate-y-1/2 -translate-x-1/2" />
        
        <div className="flex justify-between items-center relative z-10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <UserCircle className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium">Suministros Sese</p>
              <h1 className="text-white text-xl font-bold font-headline">Benigno Rojas</h1>
            </div>
          </div>
          <div className="bg-green-500 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm flex items-center gap-1">
            < Zap className="w-3 h-3" /> Online
          </div>
        </div>

        <Card className="bg-white/10 border-none backdrop-blur-md relative z-10">
          <CardContent className="p-4 flex items-center gap-4 text-white">
            <Clock className="w-8 h-8 opacity-80" />
            <div>
              <p className="text-xs opacity-80 uppercase font-bold tracking-widest">Turno Actual</p>
              <p className="text-lg font-bold">
                {currentShift ? formatShiftLabel(currentShift as any) : "Calculando..."}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="px-6 -mt-10 relative z-20 space-y-8">
        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-4">
          <Link href="/puntos/new" className="block">
            <Button className="w-full h-24 bg-card hover:bg-card/90 text-primary border-none shadow-lg rounded-2xl flex flex-col gap-2 transition-transform active:scale-95 group">
              <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center group-hover:bg-primary/20">
                <Plus className="w-6 h-6" />
              </div>
              <span className="font-bold text-xs uppercase tracking-tight">Nuevo Punto</span>
            </Button>
          </Link>
          <Link href="/puntos" className="block">
            <Button className="w-full h-24 bg-card hover:bg-card/90 text-accent border-none shadow-lg rounded-2xl flex flex-col gap-2 transition-transform active:scale-95 group">
              <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center group-hover:bg-accent/20">
                <ListTodo className="w-6 h-6" />
              </div>
              <span className="font-bold text-xs uppercase tracking-tight">Ver Lista</span>
            </Button>
          </Link>
        </div>

        {/* Current Points Section */}
        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-primary font-headline">Pendientes Críticos</h2>
            <Link href="/puntos" className="text-xs text-primary font-bold flex items-center gap-1 hover:underline">
              Ver todos <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-4">
            {!isLoaded ? (
              <div className="py-8 text-center text-muted-foreground italic text-sm">Cargando memoria...</div>
            ) : openPuntos.length === 0 ? (
              <div className="py-12 text-center bg-white/50 border border-dashed rounded-2xl space-y-2">
                <ClipboardList className="w-8 h-8 mx-auto opacity-20" />
                <p className="text-muted-foreground text-sm">¡Excelente! No hay pendientes.</p>
              </div>
            ) : (
              openPuntos.map(punto => (
                <PuntoCard 
                  key={punto.id} 
                  punto={punto} 
                  onStatusChange={updatePuntoStatus} 
                  onAddFollowUp={addFollowUp}
                />
              ))
            )}
          </div>
        </section>

        {/* Stats Summary */}
        <section className="bg-card p-6 rounded-[2rem] shadow-sm border space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground text-center">Resumen del Estado</h2>
          <div className="grid grid-cols-3 divide-x text-center">
            <div>
              <p className="text-2xl font-bold text-primary">{stats.open}</p>
              <p className="text-[10px] text-muted-foreground font-bold">ABIERTOS</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-accent">{stats.progress}</p>
              <p className="text-[10px] text-muted-foreground font-bold">PROGRESO</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-green-600">{stats.closed}</p>
              <p className="text-[10px] text-muted-foreground font-bold">CERRADOS</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
