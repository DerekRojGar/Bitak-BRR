'use client';

import { useState, useMemo, useEffect } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, AlertCircle, Timer, CheckCircle2, Loader2, ChevronsUpDown, ArrowUp, ArrowDown, Filter, ChevronDown, FileSpreadsheet, File as FileIcon } from 'lucide-react';
import { Punto, PuntoStatus, Nave } from '@/lib/types';
import { format, parseISO, isBefore, startOfDay, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { exportPuntosToCSV, exportPuntosToPDF } from '@/lib/export-utils';

type SortKey = keyof Punto | 'semaforo';
type SortDirection = 'asc' | 'desc';
type TrafficStatus = 'Red' | 'Yellow' | 'Green';

const NAVE_OPTIONS: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
const TRAFFIC_OPTIONS: { value: TrafficStatus; label: string; icon: any; color: string }[] = [
  { value: 'Red', label: 'Vencidos', icon: AlertCircle, color: 'text-red-600' },
  { value: 'Yellow', label: 'En Tiempo', icon: Timer, color: 'text-yellow-600' },
  { value: 'Green', label: 'Cerrados', icon: CheckCircle2, color: 'text-green-600' },
];

const statusColors: { [key in PuntoStatus]: string } = {
  'Open': 'bg-blue-100 text-blue-700 border-blue-200',
  'In Progress': 'bg-orange-100 text-orange-700 border-orange-200',
  'Closed': 'bg-green-100 text-green-700 border-green-200',
  'Pending Approval': 'bg-yellow-100 text-yellow-700 border-yellow-200',
};

const getSemaforo = (punto: Punto, today: Date) => {
    if (punto.status === 'Closed') {
      return { color: 'bg-green-500', label: 'Cerrado', icon: CheckCircle2, sortValue: 3, trafficStatus: 'Green' as const };
    }
    if (punto.targetClosureDate) {
      const targetDate = startOfDay(parseISO(punto.targetClosureDate));
      if (isValid(targetDate) && isBefore(targetDate, today)) {
        return { color: 'bg-red-500', label: 'Vencido', icon: AlertCircle, sortValue: 1, trafficStatus: 'Red' as const };
      }
    }
    return { color: 'bg-yellow-400', label: 'En Tiempo', icon: Timer, sortValue: 2, trafficStatus: 'Yellow' as const };
};

export default function ListadoPage() {
  const { puntos, isLoaded } = usePuntosStore();
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [isMounted, setIsMounted] = useState(false);
  const [today, setToday] = useState<Date | null>(null);

  const [naveFilters, setNaveFilters] = useState<Nave[]>([]);
  const [trafficFilters, setTrafficFilters] = useState<TrafficStatus[]>([]);

  useEffect(() => {
    setIsMounted(true);
    setToday(startOfDay(new Date()));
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

  const sortedPuntos = useMemo(() => {
    if (!isMounted || !today) return [];

    let filtered = puntos
      .filter(p => p.description.toLowerCase().includes(search.toLowerCase()))
      .filter(p => naveFilters.length === 0 || naveFilters.includes(p.nave))
      .filter(p => {
        if (trafficFilters.length === 0) return true;
        const { trafficStatus } = getSemaforo(p, today);
        return trafficFilters.includes(trafficStatus);
      });

    return filtered.sort((a, b) => {
      let valA: any;
      let valB: any;

      if (sortKey === 'semaforo') {
        valA = getSemaforo(a, today).sortValue;
        valB = getSemaforo(b, today).sortValue;
      } else {
        valA = a[sortKey as keyof Punto];
        valB = b[sortKey as keyof Punto];
      }
      
      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [puntos, search, sortKey, sortDirection, today, naveFilters, trafficFilters, isMounted]);
  
  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDirection('desc');
    }
  };
  
  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ChevronsUpDown className="h-3 w-3 ml-2 opacity-30" />;
    return sortDirection === 'asc' ? <ArrowUp className="h-3 w-3 ml-2" /> : <ArrowDown className="h-3 w-3 ml-2" />;
  }

  const handleExportExcel = () => {
    exportPuntosToCSV(sortedPuntos, 'Listado_Puntos');
  };

  const handleExportPDF = async () => {
      await exportPuntosToPDF(sortedPuntos);
  };

  if (!isMounted || !isLoaded) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-4 pb-24 space-y-6 md:max-w-4xl md:mx-auto">
      <header className="space-y-4">
        <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-primary font-headline">Listado de Puntos</h1>
            <div className="flex items-center gap-2">
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleExportExcel}
                    className="h-9 gap-2 border-green-600 text-green-600 hover:bg-green-50 shadow-sm"
                    disabled={sortedPuntos.length === 0}
                >
                    <FileSpreadsheet className="h-4 w-4" />
                    Excel
                </Button>
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleExportPDF}
                    className="h-9 gap-2 border-red-600 text-red-600 hover:bg-red-50 shadow-sm"
                    disabled={sortedPuntos.length === 0}
                >
                    <FileIcon className="h-4 w-4" />
                    PDF
                </Button>
            </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar por descripción..." 
            className="pl-9 bg-card shadow-sm max-w-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </header>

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

      <div className="bg-card rounded-xl shadow-sm border overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[50px]">#</TableHead>
                <TableHead className="w-[20px] p-2">
                  <Button variant="ghost" size="sm" onClick={() => handleSort('semaforo')} className="p-0 h-auto hover:bg-transparent">
                    {renderSortIcon('semaforo')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" size="sm" onClick={() => handleSort('description')} className="font-bold p-0 h-auto hover:bg-transparent">
                    Descripción
                    {renderSortIcon('description')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" size="sm" onClick={() => handleSort('nave')} className="font-bold p-0 h-auto hover:bg-transparent">
                    Nave
                    {renderSortIcon('nave')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" size="sm" onClick={() => handleSort('responsable')} className="font-bold p-0 h-auto hover:bg-transparent">
                    Responsable
                    {renderSortIcon('responsable')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" size="sm" onClick={() => handleSort('targetClosureDate')} className="font-bold p-0 h-auto hover:bg-transparent">
                    Fecha Meta
                    {renderSortIcon('targetClosureDate')}
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" size="sm" onClick={() => handleSort('status')} className="font-bold p-0 h-auto hover:bg-transparent">
                    Estado
                    {renderSortIcon('status')}
                  </Button>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedPuntos.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No se encontraron puntos.
                    </TableCell>
                 </TableRow>
              ) : (
                sortedPuntos.map((punto, index) => {
                  if (!today) return null;
                  const semaforo = getSemaforo(punto, today);
                  return (
                    <TableRow key={punto.id}>
                      <TableCell className="font-medium text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="p-2">
                        <div className={cn("w-3 h-3 rounded-full mx-auto", semaforo.color)} title={semaforo.label} />
                      </TableCell>
                      <TableCell className="font-medium text-sm max-w-xs truncate">{punto.description}</TableCell>
                      <TableCell className="text-xs">{punto.nave}</TableCell>
                      <TableCell className="text-xs">{punto.responsable}</TableCell>
                      <TableCell className="text-xs">
                        {punto.targetClosureDate ? format(parseISO(punto.targetClosureDate), 'dd MMM yyyy', { locale: es }) : '-'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("text-[10px]", statusColors[punto.status])}>
                          {punto.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
