"use client"

import { useState, useEffect, useMemo } from 'react';
import { useOperativoStore } from '@/lib/operativo-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Plus, Users, Clock, ArrowRight, Loader2, TrendingDown, Timer, Calendar, Trash2, BarChart3, Filter, LayoutGrid, List, ChevronRight, FileSpreadsheet } from 'lucide-react';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Nave } from '@/lib/types';
import { exportOperativoToCSV } from '@/lib/export-utils';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';

const NAVES: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];

/**
 * Componente personalizado para las etiquetas del eje X de la gráfica.
 * Muestra el turno para cada barra y el nombre de la Nave centrado una sola vez.
 */
const CustomXAxisTick = (props: any) => {
  const { x, y, payload } = props;
  if (!payload || !payload.value) return null;

  const parts = payload.value.split(' ');
  const naveCode = parts[0];
  const turno = parts[1];
  const index = payload.index;

  return (
    <g transform={`translate(${x},${y})`}>
      {/* Etiqueta del Turno (T1, T2, T3) */}
      <text 
        x={0} 
        y={0} 
        dy={12} 
        textAnchor="middle" 
        fill="#94a3b8" 
        style={{ fontSize: '9px', fontWeight: 600, textTransform: 'uppercase' }}
      >
        {turno}
      </text>
      
      {/* Etiqueta de la Nave (Solo en el turno T2 para agrupar visualmente) */}
      {index % 3 === 1 && (
        <text 
          x={0} 
          y={28} 
          textAnchor="middle" 
          fill="#4338ca" 
          style={{ fontSize: '10px', fontWeight: 800 }}
        >
          {naveCode}
        </text>
      )}
    </g>
  );
};

export default function OperativoDashboardPage() {
  const { registros, deleteRegistro, isLoaded } = useOperativoStore();
  const [isMounted, setIsMounted] = useState(false);
  const [naveFilters, setNaveFilters] = useState<Nave[]>([]);
  
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const toggleNaveFilter = (nave: Nave) => {
    setNaveFilters(prev => 
      prev.includes(nave) ? prev.filter(n => n !== nave) : [...prev, nave]
    );
  };

  const filteredRegistros = useMemo(() => {
    if (naveFilters.length === 0) return registros;
    return registros.filter(r => naveFilters.includes(r.nave));
  }, [registros, naveFilters]);

  // Agrupa registros por Nave y Shift para el día más reciente
  const summaryByNave = useMemo(() => {
    const summary: Record<string, Record<number, { ausentismo: number, extra: number, date: string }>> = {};
    
    NAVES.forEach(nave => {
      const naveRegs = registros.filter(r => r.nave === nave);
      if (naveRegs.length > 0) {
        const latestDate = naveRegs[0].date;
        summary[nave] = {};
        
        [1, 2, 3].forEach(shift => {
          const reg = naveRegs.find(r => r.date === latestDate && r.shift === shift);
          if (reg) {
            summary[nave][shift] = {
              ausentismo: reg.ausentismoCount,
              extra: reg.tiempoExtraHours,
              date: reg.date
            };
          }
        });
      }
    });
    
    return summary;
  }, [registros]);

  // Prepara datos para la gráfica: Siempre los 3 turnos de todas las naves del día más reciente
  const chartData = useMemo(() => {
    if (registros.length === 0) return [];
    
    const latestDate = registros[0].date;
    const data: any[] = [];
    
    NAVES.forEach(nave => {
      [1, 2, 3].forEach(shift => {
        const reg = registros.find(r => r.date === latestDate && r.nave === nave && r.shift === shift);
        data.push({
          naveCode: nave.replace('Nave ', 'N'),
          turno: `T${shift}`,
          fullName: `${nave.replace('Nave ', 'N')} T${shift}`,
          ausentismo: reg ? reg.ausentismoCount : 0,
          extra: reg ? reg.tiempoExtraHours : 0,
        });
      });
    });
    
    return data;
  }, [registros]);

  const stats = useMemo(() => {
    const totalAusentismo = registros.reduce((acc, r) => acc + r.ausentismoCount, 0);
    const totalTiempoExtra = registros.reduce((acc, r) => acc + r.tiempoExtraHours, 0);
    return { totalAusentismo, totalTiempoExtra };
  }, [registros]);

  const handleExportExcel = () => {
    exportOperativoToCSV(registros);
  };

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
              <h1 className="text-white text-xl font-bold font-headline">Ausentismo</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={handleExportExcel}
              className="h-8 w-8 p-0 bg-white/10 text-white hover:bg-white/20 border border-white/20 rounded-full"
              disabled={registros.length === 0}
            >
              <FileSpreadsheet className="h-4 w-4" />
            </Button>
            <div className="bg-white/10 text-white px-3 py-1 rounded-full text-[10px] font-bold uppercase border border-white/20">
               Local
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 relative z-10">
          <Card className="bg-white/10 border-none backdrop-blur-md">
            <CardContent className="p-3 text-white">
              <p className="text-[10px] opacity-70 font-bold uppercase">Tot. Ausentismos</p>
              <p className="text-2xl font-bold">{stats.totalAusentismo}</p>
            </CardContent>
          </Card>
          <Card className="bg-white/10 border-none backdrop-blur-md">
            <CardContent className="p-3 text-white">
              <p className="text-[10px] opacity-70 font-bold uppercase">Tot. T. Extra</p>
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

        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-12 bg-white border shadow-sm rounded-xl mb-6">
            <TabsTrigger value="general" className="flex items-center gap-2 font-bold text-xs uppercase tracking-tight">
              <LayoutGrid className="w-4 h-4" />
              General por Nave
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2 font-bold text-xs uppercase tracking-tight">
              <List className="w-4 h-4" />
              Historial / Filtro
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-6">
            {/* Chart Section */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 px-1">
                <BarChart3 className="w-5 h-5 text-indigo-700" />
                <h2 className="text-lg font-bold text-primary font-headline">Tendencia Operativa (24h)</h2>
              </div>
              <Card className="shadow-sm border-none ring-1 ring-border overflow-hidden">
                <CardHeader className="p-4 pb-0">
                  <div className="flex justify-between items-center mb-1">
                    <CardDescription className="text-[10px] font-bold uppercase text-muted-foreground flex items-center gap-2">
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Ausencias</span>
                      <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> Tiempo Extra</span>
                    </CardDescription>
                    <span className="text-[9px] font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      {registros.length > 0 ? format(parseISO(registros[0].date), 'dd MMM yyyy', { locale: es }) : '---'}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-2 pt-6">
                  <div className="h-[280px] w-full">
                    {registros.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -30, bottom: 40 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                          <XAxis 
                            dataKey="fullName" 
                            axisLine={false} 
                            tickLine={false} 
                            interval={0}
                            tick={<CustomXAxisTick />}
                            height={60}
                          />
                          <YAxis 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{fontSize: 9, fill: '#94a3b8', fontWeight: 600}} 
                          />
                          <Tooltip 
                            cursor={{fill: '#f8fafc'}}
                            contentStyle={{ 
                              borderRadius: '12px', 
                              border: '1px solid #e2e8f0', 
                              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)',
                              fontSize: '11px',
                              fontWeight: 'bold'
                            }}
                          />
                          <Bar 
                            dataKey="ausentismo" 
                            name="Ausencias" 
                            fill="#ef4444" 
                            radius={[2, 2, 0, 0]} 
                            barSize={7} 
                          />
                          <Bar 
                            dataKey="extra" 
                            name="Tiempo Extra" 
                            fill="#f97316" 
                            radius={[2, 2, 0, 0]} 
                            barSize={7} 
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground text-xs italic bg-slate-50 rounded-xl border border-dashed">
                        Sin datos suficientes para graficar.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Summary by Nave with 3 Shifts */}
            <section className="space-y-4">
              <div className="flex items-center gap-2 px-1">
                <LayoutGrid className="w-5 h-5 text-indigo-700" />
                <h2 className="text-lg font-bold text-primary font-headline">Estado por Ubicación (3 Turnos)</h2>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                {NAVES.filter(nave => summaryByNave[nave]).map(nave => {
                  const shiftsData = summaryByNave[nave];
                  const firstDate = Object.values(shiftsData)[0]?.date;

                  return (
                    <Card key={nave} className="shadow-sm border-l-4 border-indigo-500 overflow-hidden">
                      <CardHeader className="p-4 pb-2 bg-indigo-50/30">
                        <div className="flex justify-between items-center">
                          <p className="text-sm font-black text-indigo-700 uppercase tracking-tight">{nave}</p>
                          <div className="flex items-center gap-1.5 text-[10px] font-bold text-muted-foreground">
                             <Calendar className="w-3 h-3" />
                             {firstDate ? format(parseISO(firstDate), 'dd/MM/yyyy') : '---'}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4">
                        <div className="grid grid-cols-3 gap-2">
                          {[1, 2, 3].map(shift => {
                            const data = shiftsData[shift];
                            if (!data) return (
                              <div key={shift} className="bg-slate-50 rounded-xl p-2.5 border border-dashed flex flex-col items-center justify-center opacity-40">
                                <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Turno {shift}</p>
                                <div className="text-[10px] font-black text-slate-300">SIN DATOS</div>
                              </div>
                            );
                            
                            const balance = data.extra - data.ausentismo;
                            return (
                              <div key={shift} className="bg-white rounded-xl p-2.5 border shadow-sm flex flex-col items-center">
                                <p className="text-[8px] font-black text-indigo-700 uppercase mb-2">Turno {shift}</p>
                                <div className="flex justify-between w-full text-[9px] font-bold mb-2">
                                  <span className="text-red-600">A: {data.ausentismo}</span>
                                  <span className="text-orange-600">E: {data.extra}</span>
                                </div>
                                <div className={cn(
                                  "w-full text-center rounded-lg py-1 text-[10px] font-black border",
                                  balance < 0 ? "bg-red-50 text-red-700 border-red-100" : 
                                  balance > 0 ? "bg-green-50 text-green-700 border-green-100" : 
                                  "bg-slate-50 text-slate-500 border-slate-100"
                                )}>
                                  {balance > 0 ? `+${balance}` : balance}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="flex justify-between items-center px-1">
              <h2 className="text-lg font-bold text-primary font-headline">Historial de Turnos</h2>
              
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="h-8 gap-2 text-[10px] font-bold uppercase">
                    <Filter className="w-3.5 h-3.5" />
                    Filtrar Nave {naveFilters.length > 0 && `(${naveFilters.length})`}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[180px] p-2" align="end">
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2 pb-2 mb-2 border-b">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-6 text-[10px] w-full"
                        onClick={() => setNaveFilters([])}
                      >
                        Limpiar filtro
                      </Button>
                    </div>
                    {NAVES.map((nave) => (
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

            {!isLoaded ? (
              <div className="py-8 text-center text-muted-foreground flex flex-col items-center gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs">Cargando base local...</span>
              </div>
            ) : filteredRegistros.length === 0 ? (
              <Card className="border-dashed py-12 flex flex-col items-center justify-center text-muted-foreground">
                <Calendar className="w-10 h-10 opacity-20 mb-2" />
                <p className="text-sm">Sin registros para el filtro.</p>
              </Card>
            ) : (
              <div className="space-y-3">
                {filteredRegistros.map((reg) => (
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
                          <span className="text-[9px] font-black text-red-600 uppercase tracking-tighter">Ausentismo</span>
                          <span className="text-lg font-black text-red-700">{reg.ausentismoCount}</span>
                        </div>
                        <div className="bg-orange-50/50 p-3 rounded-xl border border-orange-100 flex flex-col items-center text-center">
                          <Timer className="w-4 h-4 text-orange-500 mb-1" />
                          <span className="text-[9px] font-black text-orange-600 uppercase tracking-tighter">T. Extra</span>
                          <span className="text-lg font-black text-orange-700">{reg.tiempoExtraHours}</span>
                        </div>
                      </div>

                      {reg.ausentismoBreakdown && (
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
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
