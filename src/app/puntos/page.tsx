
"use client"

import { useState, useMemo, useEffect } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import PuntoCard from '@/components/PuntoCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Filter, Loader2, AlertCircle, Timer, CheckCircle2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Nave } from '@/lib/types';
import { isBefore, parseISO, startOfDay, isValid } from 'date-fns';

const NAVES_FILTER: ('Todas' | Nave)[] = ['Todas', 'Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Todos'];

type TrafficStatus = 'All' | 'Red' | 'Yellow' | 'Green';

export default function PuntosListPage() {
  const { puntos, updatePuntoStatus, deletePunto, isLoaded, addFollowUp } = usePuntosStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [naveFilter, setNaveFilter] = useState<'Todas' | Nave>('Todas');
  const [trafficFilter, setTrafficFilter] = useState<TrafficStatus>('All');
  const [isMounted, setIsMounted] = useState(false);
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    // Definir la fecha actual solo en el cliente
    setToday(startOfDay(new Date()));
    setIsMounted(true);
  }, []);

  const filteredPuntos = useMemo(() => {
    if (!isMounted || !today) return [];
    
    return puntos.filter(p => {
      // Filtro de búsqueda
      const matchesSearch = p.description.toLowerCase().includes(search.toLowerCase());
      
      // Filtro de estado (Tab)
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      
      // Filtro de Nave
      const matchesNave = naveFilter === 'Todas' || p.nave === naveFilter;
      
      // Filtro de Semáforo (Alerta)
      let trafficStatus: TrafficStatus = 'Yellow';
      if (p.status === 'Closed') {
        trafficStatus = 'Green';
      } else if (p.targetClosureDate) {
        const targetDate = startOfDay(parseISO(p.targetClosureDate));
        if (isValid(targetDate) && isBefore(targetDate, today)) {
          trafficStatus = 'Red';
        }
      }
      
      const matchesTraffic = trafficFilter === 'All' || trafficStatus === trafficFilter;

      return matchesSearch && matchesStatus && matchesNave && matchesTraffic;
    });
  }, [puntos, search, statusFilter, naveFilter, trafficFilter, today, isMounted]);

  if (!isMounted) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 pb-24 space-y-6 md:max-w-md md:mx-auto">
      <header className="space-y-4">
        <h1 className="text-2xl font-bold text-primary font-headline">Bitácora de Puntos</h1>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por descripción..." 
            className="pl-9 bg-card shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

      <div className="space-y-4">
        <Tabs defaultValue="All" onValueChange={setStatusFilter} className="w-full">
          <TabsList className="grid w-full grid-cols-5 h-11 bg-card border shadow-sm rounded-xl">
            <TabsTrigger value="All" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Todos</TabsTrigger>
            <TabsTrigger value="Open" className="text-xs data-[state=active]:bg-blue-600 data-[state=active]:text-white">Abiertos</TabsTrigger>
            <TabsTrigger value="In Progress" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-white">En Progreso</TabsTrigger>
            <TabsTrigger value="Pending Approval" className="text-xs data-[state=active]:bg-yellow-500 data-[state=active]:text-white">Por Aprobar</TabsTrigger>
            <TabsTrigger value="Closed" className="text-xs data-[state=active]:bg-green-600 data-[state=active]:text-white">Cerrados</TabsTrigger>
          </TabsList>
        </Tabs>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label htmlFor="nave-filter" className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider px-1">Nave</label>
            <Select value={naveFilter} onValueChange={(v) => setNaveFilter(v as any)}>
              <SelectTrigger id="nave-filter" className="w-full bg-card shadow-sm h-9 text-xs">
                <SelectValue placeholder="Nave" />
              </SelectTrigger>
              <SelectContent>
                {NAVES_FILTER.map(n => <SelectItem key={n} value={n} className="text-xs">{n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="traffic-filter" className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider px-1">Semáforo</label>
            <Select value={trafficFilter} onValueChange={(v) => setTrafficFilter(v as TrafficStatus)}>
              <SelectTrigger id="traffic-filter" className="w-full bg-card shadow-sm h-9 text-xs">
                <SelectValue placeholder="Alerta" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All" className="text-xs">Todos</SelectItem>
                <SelectItem value="Red" className="text-xs text-red-600 font-bold">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-3 h-3" /> Vencidos
                  </div>
                </SelectItem>
                <SelectItem value="Yellow" className="text-xs text-yellow-600 font-bold">
                  <div className="flex items-center gap-2">
                    <Timer className="w-3 h-3" /> En Tiempo
                  </div>
                </SelectItem>
                <SelectItem value="Green" className="text-xs text-green-600 font-bold">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3 h-3" /> Cerrados
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {filteredPuntos.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-2xl border border-dashed text-muted-foreground space-y-2">
            <Filter className="w-12 h-12 mx-auto opacity-20" />
            <p className="text-sm">No se encontraron puntos para los filtros seleccionados.</p>
          </div>
        ) : (
          filteredPuntos.map(punto => (
            <PuntoCard 
              key={punto.id} 
              punto={punto} 
              onStatusChange={updatePuntoStatus}
              onDelete={deletePunto}
              onAddFollowUp={addFollowUp}
            />
          ))
        )}
      </div>
    </div>
  );
}
