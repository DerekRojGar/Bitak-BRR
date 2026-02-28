
"use client"

import { useState, useEffect, useMemo } from 'react';
import { useOperativoStore } from '@/lib/operativo-store';
import { getCurrentShift, formatShiftLabel } from '@/lib/shift-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Plus, Users, Clock, ArrowRight, UserCircle, Zap, Loader2, TrendingDown, Timer, Calendar, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export default function OperativoDashboardPage() {
  const { registros, deleteRegistro, isLoaded } = useOperativoStore();
  const [currentShift, setCurrentShift] = useState<number | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  
  useEffect(() => {
    setCurrentShift(getCurrentShift());
    setIsMounted(true);
  }, []);

  const recentRegistros = useMemo(() => {
    return registros.slice(0, 5);
  }, [registros]);

  const stats = useMemo(() => {
    const totalAusentismo = registros.reduce((acc, r) => acc + r.ausentismoCount, 0);
    const totalTiempoExtra = registros.reduce((acc, r) => acc + r.tiempoExtraHours, 0);
    return { totalAusentismo, totalTiempoExtra };
  }, [registros]);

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
      <div className="bg-indigo-700 pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex justify-between items-center relative z-10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Users className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium">Control de Personal</p>
              <h1 className="text-white text-xl font-bold font-headline">Operativo</h1>
            </div>
          </div>
          <div className="bg-white/10 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase border border-white/20">
             Local
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 relative z-10">
          <Card className="bg-white/10 border-none backdrop-blur-md">
            <CardContent className="p-3 text-white">
              <p className="text-[10px] opacity-70 font-bold uppercase">Ausentismos</p>
              <p className="text-2xl font-bold">{stats.totalAusentismo}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-none backdrop-blur-md">
            <CardContent className="p-3 text-white">
              <p className="text-[10px] opacity-70 font-bold uppercase">Hrs Extra</p>
              <p className="text-2xl font-bold">{stats.totalTiempoExtra}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="px-6 -mt-8 relative z-20 space-y-6">
        <Link href="/operativo/new" className="block">
          <Button className="w-full h-14 bg-accent hover:bg-accent/90 text-white shadow-lg rounded-2xl gap-3 font-bold">
            <Plus className="w-5 h-5" />
            NUEVO REGISTRO DIARIO
          </Button>
        </Link>

        <section className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-primary font-headline">Últimos Registros</h2>
          </div>

          {!isLoaded ? (
            <div className="py-8 text-center text-muted-foreground flex flex-col items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span className="text-xs">Cargando base local...</span>
            </div>
          ) : registros.length === 0 ? (
            <Card className="border-dashed py-12 flex flex-col items-center justify-center text-muted-foreground">
              <Calendar className="w-10 h-10 opacity-20 mb-2" />
              <p className="text-sm">Sin registros operativos.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {recentRegistros.map((reg) => (
                <Card key={reg.id} className="overflow-hidden shadow-sm border-l-4 border-indigo-500">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                          {format(parseISO(reg.date), "EEEE, d MMM", { locale: es })}
                        </p>
                        <h3 className="font-bold text-indigo-700">{reg.nave}</h3>
                      </div>
                      <div className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold">
                        Turno {reg.shift}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mt-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center">
                          <TrendingDown className="w-4 h-4 text-red-500" />
                        </div>
                        <div>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold">Ausentismo</p>
                          <p className="text-sm font-bold">{reg.ausentismoCount} pers.</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center">
                          <Timer className="w-4 h-4 text-orange-500" />
                        </div>
                        <div>
                          <p className="text-[9px] text-muted-foreground uppercase font-bold">T. Extra</p>
                          <p className="text-sm font-bold">{reg.tiempoExtraHours} hrs</p>
                        </div>
                      </div>
                    </div>
                    
                    {reg.notes && (
                      <p className="mt-3 text-xs italic text-muted-foreground border-t pt-2">
                        "{reg.notes}"
                      </p>
                    )}
                    
                    <div className="mt-3 flex justify-between items-center text-[9px] text-muted-foreground font-bold">
                       <span>Por: {reg.createdBy}</span>
                       <Button 
                         variant="ghost" 
                         size="icon" 
                         className="h-6 w-6 text-red-300 hover:text-red-500"
                         onClick={() => deleteRegistro(reg.id)}
                       >
                         <Trash2 className="h-3 w-3" />
                       </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
