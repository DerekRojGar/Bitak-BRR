
"use client"

import { useState, useMemo, useEffect } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import PuntoCard from '@/components/PuntoCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Filter, Loader2, AlertCircle, Timer, CheckCircle2, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Nave } from '@/lib/types';
import { isBefore, parseISO, startOfDay, isValid } from 'date-fns';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type TrafficStatus = 'Red' | 'Yellow' | 'Green';

const NAVE_OPTIONS: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
const TRAFFIC_OPTIONS: { value: TrafficStatus; label: string; icon: any; color: string }[] = [
  { value: 'Red', label: 'Vencidos', icon: AlertCircle, color: 'text-red-600' },
  { value: 'Yellow', label: 'En Tiempo', icon: Timer, color: 'text-yellow-600' },
  { value: 'Green', label: 'Cerrados', icon: CheckCircle2, color: 'text-green-600' },
];

export default function PuntosListPage() {
  const { puntos, updatePuntoStatus, deletePunto, isLoaded, addFollowUp, updatePuntoDescription } = usePuntosStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [naveFilters, setNaveFilters] = useState<Nave[]>([]);
  const [trafficFilters, setTrafficFilters] = useState<TrafficStatus[]>([]);
  const [isMounted, setIsMounted] = useState(false);
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    setToday(startOfDay(new Date()));
    setIsMounted(true);
  }, []);

  const toggleNaveFilter = (nave: Nave) => {
    setNaveFilters(prev => 
      prev.includes(nave) ? prev.filter(n => n !== nave) : [...prev, nave]
    );
  };

  const toggleTrafficFilter = (status: TrafficStatus) => {
    setTrafficFilters(prev => 
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const filteredPuntos = useMemo(() => {
    if (!isMounted || !today) return [];
    
    return puntos.filter(p => {
      const matchesSearch = p.description.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchesNave = naveFilters.length === 0 || naveFilters.includes(p.nave);
      
      let trafficStatus: TrafficStatus = 'Yellow';
      if (p.status === 'Closed') {
        trafficStatus = 'Green';
      } else if (p.targetClosureDate) {
        const targetDate = startOfDay(parseISO(p.targetClosureDate));
        if (isValid(targetDate) && isBefore(targetDate, today)) {
          trafficStatus = 'Red';
        }
      }
      
      const matchesTraffic = trafficFilters.length === 0 || trafficFilters.includes(trafficStatus);

      return matchesSearch && matchesStatus && matchesNave && matchesTraffic;
    });
  }, [puntos, search, statusFilter, naveFilters, trafficFilters, today, isMounted]);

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
            <label className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider px-1">Naves</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between h-9 text-xs bg-card shadow-sm border-input">
                  <span className="truncate">
                    {naveFilters.length === 0 ? 'Todas' : `${naveFilters.length} Selecc.`}
                  </span>
                  <ChevronDown className="h-3 w-3 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[180px] p-2" align="start">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 pb-2 mb-2 border-b">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 text-[10px] w-full"
                      onClick={() => setNaveFilters([])}
                    >
                      Limpiar todas
                    </Button>
                  </div>
                  {NAVE_OPTIONS.map((nave) => (
                    <div key={nave} className="flex items-center space-x-2 p-1 hover:bg-muted/50 rounded-md transition-colors">
                      <Checkbox 
                        id={`nave-${nave}`} 
                        checked={naveFilters.includes(nave)}
                        onCheckedChange={() => toggleNaveFilter(nave)}
                      />
                      <label 
                        htmlFor={`nave-${nave}`}
                        className="text-xs font-medium leading-none cursor-pointer flex-1"
                      >
                        {nave}
                      </label>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider px-1">Semáforo</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-between h-9 text-xs bg-card shadow-sm border-input">
                  <span className="truncate">
                    {trafficFilters.length === 0 ? 'Todos' : `${trafficFilters.length} Selecc.`}
                  </span>
                  <ChevronDown className="h-3 w-3 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[180px] p-2" align="start">
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 pb-2 mb-2 border-b">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-6 text-[10px] w-full"
                      onClick={() => setTrafficFilters([])}
                    >
                      Limpiar todos
                    </Button>
                  </div>
                  {TRAFFIC_OPTIONS.map((option) => (
                    <div key={option.value} className="flex items-center space-x-2 p-1 hover:bg-muted/50 rounded-md transition-colors">
                      <Checkbox 
                        id={`traffic-${option.value}`} 
                        checked={trafficFilters.includes(option.value)}
                        onCheckedChange={() => toggleTrafficFilter(option.value)}
                      />
                      <label 
                        htmlFor={`traffic-${option.value}`}
                        className={cn(
                          "flex items-center gap-2 text-xs font-medium leading-none cursor-pointer flex-1",
                          option.color
                        )}
                      >
                        <option.icon className="w-3 h-3" />
                        {option.label}
                      </label>
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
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
              onDescriptionChange={updatePuntoDescription}
            />
          ))
        )}
      </div>
    </div>
  );
}
