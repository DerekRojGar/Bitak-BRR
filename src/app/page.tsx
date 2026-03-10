
"use client"

import { useState, useEffect, useMemo } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import { getCurrentShift, formatShiftLabel } from '@/lib/shift-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Plus, 
  ListTodo, 
  ClipboardList, 
  Clock, 
  ArrowRight, 
  UserCircle, 
  Zap, 
  Loader2, 
  AlertCircle, 
  Timer, 
  CheckCircle2, 
  Database,
  Info,
  ShieldAlert
} from 'lucide-react';
import Link from 'next/link';
import PuntoCard from '@/components/PuntoCard';
import { Nave } from '@/lib/types';
import { startOfDay, parseISO, isBefore, isValid } from 'date-fns';
import { cn } from '@/lib/utils';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert"

export default function HomePage() {
  const { puntos, updatePuntoStatus, isLoaded, addFollowUp, updatePuntoDescription } = usePuntosStore();
  const [currentShift, setCurrentShift] = useState<number | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    setCurrentShift(getCurrentShift());
    setIsMounted(true);
  }, []);

  const openPuntos = useMemo(() => {
    if (!isMounted) return [];
    return puntos.filter(p => p.status !== 'Closed').slice(0, 3);
  }, [puntos, isMounted]);

  const naveStats = useMemo(() => {
    if (!isMounted) return [];
    
    const naves: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
    const today = startOfDay(new Date());

    return naves.map(nave => {
      const navePuntos = puntos.filter(p => p.nave === nave);
      
      let red = 0;
      let yellow = 0;
      let green = 0;

      navePuntos.forEach(p => {
        if (p.status === 'Closed') {
          green++;
        } else {
          const targetDate = p.targetClosureDate ? startOfDay(parseISO(p.targetClosureDate)) : null;
          if (targetDate && isValid(targetDate) && isBefore(targetDate, today)) {
            red++;
          } else {
            yellow++;
          }
        }
      });

      return {
        nave,
        red,
        yellow,
        green,
        total: navePuntos.length
      };
    }).filter(s => s.total > 0 || s.nave === 'Todos'); // Mostrar naves con actividad o "Todos"
  }, [puntos, isMounted]);
  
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
                {currentShift ? formatShiftLabel(currentShift as any) : "Cargando..."}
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
              <div className="py-8 text-center text-muted-foreground italic text-sm">Sincronizando...</div>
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
                  onDescriptionChange={updatePuntoDescription}
                />
              ))
            )}
          </div>
        </section>

        {/* Stats Summary Breakdown by Nave */}
        <section className="bg-card p-6 rounded-[2rem] shadow-sm border space-y-4 overflow-hidden">
          <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground text-center">Resumen por Nave</h2>
          
          <div className="space-y-3">
            {/* Table Header */}
            <div className="grid grid-cols-4 text-center text-[9px] font-bold text-muted-foreground uppercase tracking-tighter pb-2 border-b">
              <div className="text-left">Ubicación</div>
              <div className="flex items-center justify-center gap-1"><AlertCircle className="w-2.5 h-2.5 text-red-500" /> Vencidos</div>
              <div className="flex items-center justify-center gap-1"><Timer className="w-2.5 h-2.5 text-yellow-500" /> Tiempo</div>
              <div className="flex items-center justify-center gap-1"><CheckCircle2 className="w-2.5 h-2.5 text-green-500" /> Cerrados</div>
            </div>

            {/* Table Body */}
            <div className="space-y-2.5">
              {naveStats.map((stat) => (
                <div key={stat.nave} className="grid grid-cols-4 items-center text-center py-1">
                  <div className="text-left text-xs font-bold text-primary truncate pr-1">
                    {stat.nave}
                  </div>
                  <div className={cn(
                    "text-sm font-bold",
                    stat.red > 0 ? "text-red-600" : "text-muted-foreground/30"
                  )}>
                    {stat.red}
                  </div>
                  <div className={cn(
                    "text-sm font-bold",
                    stat.yellow > 0 ? "text-yellow-600" : "text-muted-foreground/30"
                  )}>
                    {stat.yellow}
                  </div>
                  <div className={cn(
                    "text-sm font-bold",
                    stat.green > 0 ? "text-green-600" : "text-muted-foreground/30"
                  )}>
                    {stat.green}
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="pt-4 mt-2 border-t flex justify-around items-center">
            <div className="flex flex-col items-center">
              <p className="text-xs font-bold text-primary">{puntos.length}</p>
              <p className="text-[8px] uppercase font-bold text-muted-foreground">Total Puntos</p>
            </div>
            <div className="w-px h-6 bg-border" />
            <div className="flex flex-col items-center">
              <p className="text-xs font-bold text-green-600">
                {puntos.filter(p => p.status === 'Closed').length}
              </p>
              <p className="text-[8px] uppercase font-bold text-muted-foreground">Logrados</p>
            </div>
          </div>
        </section>

        {/* Información de Almacenamiento Local */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Database className="w-5 h-5 text-slate-500" />
            <h2 className="text-sm font-bold text-slate-700 uppercase tracking-tight">Información de Datos</h2>
          </div>
          
          <Alert className="bg-white border-slate-200 shadow-sm rounded-2xl">
            <Info className="h-4 w-4 text-primary" />
            <AlertTitle className="text-xs font-bold text-slate-900">¿Dónde están mis datos?</AlertTitle>
            <AlertDescription className="text-[11px] text-slate-600 space-y-2 mt-2">
              <p>
                Toda la información se guarda <strong>exclusivamente en este dispositivo</strong> (dentro del navegador). No existe una carpeta visible en tu explorador de archivos para estos datos.
              </p>
              <div className="flex items-start gap-2 bg-amber-50 p-2 rounded-lg border border-amber-100">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-amber-800 font-medium">
                  <strong>Aviso:</strong> Si borras el historial o datos del navegador, los registros podrían eliminarse. Usa el botón <strong>Excel</strong> en la sección de Reportes para respaldar tu información.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        </section>
      </div>
    </div>
  );
}
