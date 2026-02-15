"use client"

import { useState } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import PuntoCard from '@/components/PuntoCard';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Search, Filter, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Nave } from '@/lib/types';

const NAVES_FILTER: ('Todas' | Nave)[] = ['Todas', 'Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Todos'];

export default function PuntosListPage() {
  const { puntos, updatePuntoStatus, deletePunto, isLoaded } = usePuntosStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [naveFilter, setNaveFilter] = useState<'Todas' | Nave>('Todas');

  const filteredPuntos = puntos.filter(p => {
    const matchesSearch = p.description.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
    const matchesNave = naveFilter === 'Todas' || p.nave === naveFilter;
    return matchesSearch && matchesStatus && matchesNave;
  });

  if (!isLoaded) {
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
          <TabsList className="grid w-full grid-cols-4 h-11 bg-card border shadow-sm rounded-xl">
            <TabsTrigger value="All" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Todos</TabsTrigger>
            <TabsTrigger value="Open" className="text-xs data-[state=active]:bg-blue-600 data-[state=active]:text-white">Abiertos</TabsTrigger>
            <TabsTrigger value="In Progress" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-white">En Progreso</TabsTrigger>
            <TabsTrigger value="Closed" className="text-xs data-[state=active]:bg-green-600 data-[state=active]:text-white">Cerrados</TabsTrigger>
          </TabsList>
        </Tabs>
        
        <div>
          <label htmlFor="nave-filter" className="text-xs text-muted-foreground font-medium px-1">Filtrar por Nave</label>
          <Select value={naveFilter} onValueChange={(v) => setNaveFilter(v as any)}>
            <SelectTrigger id="nave-filter" className="w-full bg-card shadow-sm mt-1">
              <SelectValue placeholder="Seleccionar nave" />
            </SelectTrigger>
            <SelectContent>
              {NAVES_FILTER.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredPuntos.length === 0 ? (
          <div className="text-center py-20 bg-card rounded-2xl border border-dashed text-muted-foreground space-y-2">
            <Filter className="w-12 h-12 mx-auto opacity-20" />
            <p>No se encontraron puntos para los filtros seleccionados.</p>
          </div>
        ) : (
          filteredPuntos.map(punto => (
            <PuntoCard 
              key={punto.id} 
              punto={punto} 
              onStatusChange={updatePuntoStatus}
              onDelete={deletePunto}
            />
          ))
        )}
      </div>
    </div>
  );
}
