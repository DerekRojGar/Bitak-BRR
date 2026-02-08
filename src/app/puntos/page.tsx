"use client"

import { useState } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import PuntoCard from '@/components/PuntoCard';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Search, Filter, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';

export default function PuntosListPage() {
  const { puntos, updatePuntoStatus, deletePunto, isLoaded } = usePuntosStore();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');

  const filteredPuntos = puntos.filter(p => {
    const matchesSearch = p.description.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || p.status === filter;
    return matchesSearch && matchesFilter;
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
        <h1 className="text-2xl font-bold text-primary font-headline">Puntos de Seguimiento</h1>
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

      <Tabs defaultValue="All" onValueChange={setFilter} className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-11 bg-card border shadow-sm rounded-xl">
          <TabsTrigger value="All" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">Todos</TabsTrigger>
          <TabsTrigger value="Open" className="text-xs data-[state=active]:bg-blue-600 data-[state=active]:text-white">Abiertos</TabsTrigger>
          <TabsTrigger value="In Progress" className="text-xs data-[state=active]:bg-accent data-[state=active]:text-white">En Progreso</TabsTrigger>
          <TabsTrigger value="Closed" className="text-xs data-[state=active]:bg-green-600 data-[state=active]:text-white">Cerrados</TabsTrigger>
        </TabsList>

        <div className="mt-6 space-y-4">
          {filteredPuntos.length === 0 ? (
            <div className="text-center py-20 bg-card rounded-2xl border border-dashed text-muted-foreground space-y-2">
              <Filter className="w-12 h-12 mx-auto opacity-20" />
              <p>No se encontraron puntos.</p>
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
      </Tabs>
    </div>
  );
}