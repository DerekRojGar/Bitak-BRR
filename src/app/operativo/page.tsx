
"use client"

import { useState, useEffect, useMemo } from 'react';
import { useOperativoStore } from '@/lib/operativo-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { 
  Plus, 
  Users, 
  Loader2, 
  TrendingDown, 
  Timer, 
  Calendar, 
  Trash2, 
  BarChart3, 
  Filter, 
  LayoutGrid, 
  List, 
  FileSpreadsheet,
  X,
  Search,
  ChevronDown
} from 'lucide-react';
import Link from 'next/link';
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Nave, Shift, AusentismoBreakdown } from '@/lib/types';
import { exportOperativoToCSV } from '@/lib/export-utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const NAVES: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
const SHIFTS: Shift[] = [1, 2, 3];
const PUESTOS: (keyof AusentismoBreakdown)[] = [
  'almacenista',
  'seguidor',
  'tractorista',
  'montacarguista',
  'supervisor',
  'jefeArea'
];

const PUESTO_LABELS: Record<string, string> = {
  almacenista: 'Almacenista',
  seguidor: 'Seguidor',
  tractorista: 'Tractorista',
  montacarguista: 'Montacarguista',
  supervisor: 'Supervisor',
  jefeArea: 'Jefe de Área'
};

const CustomXAxisTick = (props: any) => {
  const { x, y, payload } = props;
  if (!payload || !payload.value) return null;

  const parts = payload.value.split(' ');
  const naveCode = parts[0];
  const turno = parts[1];
  const index = payload.index;

  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={12} textAnchor="middle" fill="#94a3b8" style={{ fontSize: '9px', fontWeight: 600, textTransform: 'uppercase' }}>
        {turno}
      </text>
      {index % 3 === 1 && (
        <text x={0} y={28} textAnchor="middle" fill="#4338ca" style={{ fontSize: '10px', fontWeight: 800 }}>
          {naveCode}
        </text>
      )}
    </g>
  );
};

export default function OperativoDashboardPage() {
  const { registros, deleteRegistro, isLoaded } = useOperativoStore();
  const [isMounted, setIsMounted] = useState(false);
  
  // States para filtros
  const [naveFilters, setNaveFilters] = useState<Nave[]>([]);
  const [shiftFilters, setShiftFilters] = useState<Shift[]>([]);
  const [puestoFilter, setPuestoFilter] = useState<keyof AusentismoBreakdown | 'all'>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const toggleNaveFilter = (nave: Nave) => {
    setNaveFilters(prev => prev.includes(nave) ? prev.filter(n => n !== nave) : [...prev, nave]);
  };

  const toggleShiftFilter = (shift: Shift) => {
    setShiftFilters(prev => prev.includes(shift) ? prev.filter(s => s !== shift) : [...prev, shift]);
  };

  const clearFilters = () => {
    setNaveFilters([]);
    setShiftFilters([]);
    setPuestoFilter('all');
    setStartDate('');
    setEndDate('');
  };

  // Lógica de filtrado y cálculo de datos específicos por puesto
  const { filteredRegistros, stats } = useMemo(() => {
    const filtered = registros.filter(r => {
      const matchesNave = naveFilters.length === 0 || naveFilters.includes(r.nave);
      const matchesShift = shiftFilters.length === 0 || shiftFilters.includes(r.shift);
      
      let matchesDate = true;
      if (startDate || endDate) {
        const regDate = parseISO(r.date);
        const start = startDate ? startOfDay(parseISO(startDate)) : new Date(0);
        const end = endDate ? endOfDay(parseISO(endDate)) : new Date(8640000000000000);
        matchesDate = isWithinInterval(regDate, { start, end });
      }

      return matchesNave && matchesShift && matchesDate;
    });

    // Calcular stats respetando el filtro de puesto
    const calculatedStats = filtered.reduce((acc, r) => {
      let aCount = 0;
      let eCount = 0;

      if (puestoFilter === 'all') {
        aCount = r.ausentismoCount;
        eCount = r.tiempoExtraHours;
      } else {
        aCount = r.ausentismoBreakdown?.[puestoFilter] || 0;
        eCount = r.extraHoursBreakdown?.[puestoFilter] || 0;
      }

      return {
        totalAusentismo: acc.totalAusentismo + aCount,
        totalTiempoExtra: acc.totalTiempoExtra + eCount
      };
    }, { totalAusentismo: 0, totalTiempoExtra: 0 });

    return { filteredRegistros: filtered, stats: calculatedStats };
  }, [registros, naveFilters, shiftFilters, puestoFilter, startDate, endDate]);

  const chartData = useMemo(() => {
    if (filteredRegistros.length === 0) return [];
    
    // Usamos el día más reciente de los filtrados para la gráfica
    const latestDate = filteredRegistros[0].date;
    const data: any[] = [];
    
    NAVES.forEach(nave => {
      [1, 2, 3].forEach(shift => {
        const reg = filteredRegistros.find(r => r.date === latestDate && r.nave === nave && r.shift === shift);
        
        let aVal = 0;
        let eVal = 0;

        if (reg) {
          if (puestoFilter === 'all') {
            aVal = reg.ausentismoCount;
            eVal = reg.tiempoExtraHours;
          } else {
            aVal = reg.ausentismoBreakdown?.[puestoFilter] || 0;
            eVal = reg.extraHoursBreakdown?.[puestoFilter] || 0;
          }
        }

        data.push({
          naveCode: nave.replace('Nave ', 'N'),
          turno: `T${shift}`,
          fullName: `${nave.replace('Nave ', 'N')} T${shift}`,
          ausentismo: aVal,
          extra: eVal,
        });
      });
    });
    
    return data;
  }, [filteredRegistros, puestoFilter]);

  const handleExportExcel = () => {
    exportOperativoToCSV(filteredRegistros);
  };

  if (!isMounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeFiltersCount = naveFilters.length + shiftFilters.length + (puestoFilter !== 'all' ? 1 : 0) + (startDate ? 1 : 0) + (endDate ? 1 : 0);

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
              <h1 className="text-white text-xl font-bold font-headline">Ausentismo</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleExportExcel}
              className="h-8 w-8 p-0 bg-white/10 text-white hover:bg-white/20 border border-white/20 rounded-full"
              disabled={filteredRegistros.length === 0}
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <div className="bg-white/10 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase border border-white/20">
               {puestoFilter === 'all' ? 'General' : PUESTO_LABELS[puestoFilter]}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 relative z-10">
          <Card className="bg-white/10 border-none backdrop-blur-md">
            <CardContent className="p-3 text-white">
              <p className="text-[10px] opacity-70 font-bold uppercase">Ausencias Filtro</p>
              <p className="text-2xl font-bold">{stats.totalAusentismo}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-none backdrop-blur-md">
            <CardContent className="p-3 text-white">
              <p className="text-[10px] opacity-70 font-bold uppercase">T. Extra Filtro</p>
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

        {/* Filter Bar */}
        <div className="flex items-center gap-2 bg-white p-2 rounded-xl shadow-sm border border-indigo-50">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(
                "flex-1 h-9 rounded-lg text-[11px] font-bold gap-2",
                activeFiltersCount > 0 ? "border-indigo-500 text-indigo-700 bg-indigo-50" : ""
              )}>
                <Filter className="h-3.5 w-3.5" />
                Filtros Avanzados {activeFiltersCount > 0 && `(${activeFiltersCount})`}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[280px] p-4 space-y-4" align="start">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="text-xs font-black uppercase text-indigo-700">Filtros de Búsqueda</span>
                {activeFiltersCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearFilters} className="h-6 text-[10px] text-red-500 hover:text-red-600 px-2">
                    Limpiar
                  </Button>
                )}
              </div>

              {/* Rango de Fechas */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Rango de Fechas</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input 
                    type="date" 
                    value={startDate} 
                    onChange={(e) => setStartDate(e.target.value)}
                    className="h-8 text-[10px] px-2"
                  />
                  <Input 
                    type="date" 
                    value={endDate} 
                    onChange={(e) => setEndDate(e.target.value)}
                    className="h-8 text-[10px] px-2"
                  />
                </div>
              </div>

              {/* Turnos */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Turnos</Label>
                <div className="flex gap-2">
                  {SHIFTS.map(s => (
                    <Button 
                      key={s}
                      variant={shiftFilters.includes(s) ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleShiftFilter(s)}
                      className="flex-1 h-7 text-[10px] font-bold"
                    >
                      T{s}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Naves (Scrollable) */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Naves</Label>
                <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-1">
                  {NAVES.map(n => (
                    <div key={n} className="flex items-center space-x-2">
                      <Checkbox 
                        id={`filter-nave-${n}`} 
                        checked={naveFilters.includes(n)}
                        onCheckedChange={() => toggleNaveFilter(n)}
                      />
                      <label htmlFor={`filter-nave-${n}`} className="text-[10px] font-medium leading-none cursor-pointer">{n}</label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Puesto */}
              <div className="space-y-2">
                <Label className="text-[10px] font-bold uppercase text-muted-foreground">Por Puesto</Label>
                <select 
                  value={puestoFilter} 
                  onChange={(e) => setPuestoFilter(e.target.value as any)}
                  className="w-full h-8 text-[10px] font-bold border rounded-md px-2 focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">TODOS LOS PUESTOS</option>
                  {PUESTOS.map(p => (
                    <option key={p} value={p}>{PUESTO_LABELS[p].toUpperCase()}</option>
                  ))}
                </select>
              </div>
            </PopoverContent>
          </Popover>

          {activeFiltersCount > 0 && (
            <Button variant="ghost" size="icon" onClick={clearFilters} className="h-9 w-9 text-muted-foreground hover:text-red-500 bg-slate-50 rounded-lg">
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-12 bg-white border shadow-sm rounded-xl mb-6">
            <TabsTrigger value="general" className="flex items-center gap-2 font-bold text-xs uppercase tracking-tight">
              <LayoutGrid className="w-4 h-4" />
              Vista Operativa
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2 font-bold text-xs uppercase tracking-tight">
              <List className="w-4 h-4" />
              Historial / Detalle
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6">
            {/* Chart Section */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <BarChart3 className="w-5 h-5 text-indigo-700" />
                <h2 className="text-lg font-bold text-primary font-headline">Tendencia (Filtro Activo)</h2>
              </div>
              <Card className="shadow-sm border-none ring-1 ring-border overflow-hidden bg-white">
                <CardHeader className="p-4 pb-0">
                  <div className="flex justify-between items-center mb-1">
                    <CardDescription className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-2">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Ausencias</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> Tiempo Extra</span>
                    </CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="p-2 pt-6">
                  <div className="h-[280px] w-full">
                    {filteredRegistros.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -30, bottom: 40 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis dataKey="fullName" axisLine={false} tickLine={false} interval={0} tick={<CustomXAxisTick />} height={60} />
                          <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fill: '#94a3b8', fontWeight: 600}} />
                          <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '11px', fontWeight: 'bold' }} />
                          <Bar dataKey="ausentismo" name="Ausencias" fill="#ef4444" radius={[2, 2, 0, 0]} barSize={7} />
                          <Bar dataKey="extra" name="Tiempo Extra" fill="#f97316" radius={[2, 2, 0, 0]} barSize={7} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground text-xs italic bg-slate-50 rounded-xl border border-dashed">
                        No hay registros para mostrar con estos filtros.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="flex justify-between items-center px-1">
              <h2 className="text-lg font-bold text-primary font-headline">Resultados ({filteredRegistros.length})</h2>
              {activeFiltersCount > 0 && (
                 <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded-full">Búsqueda Filtrada</span>
              )}
            </div>

            {!isLoaded ? (
              <div className="py-8 text-center text-muted-foreground flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs">Consultando base local...</span>
              </div>
            ) : filteredRegistros.length === 0 ? (
              <Card className="border-dashed py-12 flex flex-col items-center justify-center text-muted-foreground">
                <Search className="w-10 h-10 opacity-20 mb-2" />
                <p className="text-sm">No se encontraron registros para tu búsqueda.</p>
                <Button variant="link" onClick={clearFilters} className="text-indigo-600 text-xs mt-2">Borrar filtros</Button>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredRegistros.map((reg) => {
                  const aVal = puestoFilter === 'all' ? reg.ausentismoCount : (reg.ausentismoBreakdown?.[puestoFilter] || 0);
                  const eVal = puestoFilter === 'all' ? reg.tiempoExtraHours : (reg.extraHoursBreakdown?.[puestoFilter] || 0);
                  
                  return (
                    <Card key={reg.id} className="overflow-hidden shadow-sm border-l-4 border-indigo-500 animate-in fade-in slide-in-from-bottom-2 duration-300">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                               <span className="text-[10px] font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded uppercase">
                                 {reg.nave}
                               </span>
                               <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-0.5 rounded uppercase">
                                 Turno {reg.shift}
                               </span>
                            </div>
                            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                              {format(parseISO(reg.date), "EEEE, d MMM", { locale: es })}
                            </p>
                          </div>
                          <Button 
                             variant="ghost" 
                             size="icon" 
                             className="h-7 w-7 text-red-300 hover:text-red-500 hover:bg-red-50"
                             onClick={() => deleteRegistro(reg.id)}
                           >
                             <Trash2 className="h-4 w-4" />
                           </Button>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="bg-red-50/50 p-3 rounded-xl border border-red-100 flex flex-col items-center text-center">
                            <TrendingDown className="w-4 h-4 text-red-500 mb-1" />
                            <span className="text-[9px] font-black text-red-600 uppercase tracking-tighter">Ausencias {puestoFilter !== 'all' && '(P)'}</span>
                            <span className="text-lg font-black text-red-700">{aVal}</span>
                          </div>
                          <div className="bg-orange-50/50 p-3 rounded-xl border border-orange-100 flex flex-col items-center text-center">
                            <Timer className="w-4 h-4 text-orange-500 mb-1" />
                            <span className="text-[9px] font-black text-orange-600 uppercase tracking-tighter">T. Extra {puestoFilter !== 'all' && '(P)'}</span>
                            <span className="text-lg font-black text-orange-700">{eVal}</span>
                          </div>
                        </div>

                        {puestoFilter === 'all' && reg.ausentismoBreakdown && (
                          <div className="grid grid-cols-3 gap-2 p-2 bg-slate-50 rounded-lg border border-dashed mb-3">
                            {Object.entries(reg.ausentismoBreakdown).map(([puesto, cant]) => (
                              cant > 0 && (
                                <div key={puesto} className="text-center">
                                  <p className="text-[8px] uppercase font-bold text-muted-foreground truncate">{puesto}</p>
                                  <p className="text-[10px] font-black text-red-600">{cant}</p>
                                </div>
                              )
                            ))}
                          </div>
                        )}
                        
                        <div className="flex justify-between items-center pt-2 border-t border-indigo-50">
                           <div className="flex items-center gap-1.5 text-[9px] font-bold text-muted-foreground">
                             <div className="w-4 h-4 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-black text-[7px]">
                               {reg.createdBy.charAt(0)}
                             </div>
                             Jefe: {reg.createdBy}
                           </div>
                           {reg.notes && (
                             <span className="text-[9px] italic text-indigo-600 font-medium max-w-[60%] truncate">
                               "{reg.notes}"
                             </span>
                           )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
