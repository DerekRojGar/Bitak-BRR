
"use client"

import { useState, useEffect, useMemo } from 'react';
import { useHeadcountStore } from '@/lib/hc-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Users, 
  Loader2, 
  Save, 
  Info, 
  Briefcase, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  MessageSquare, 
  Clock, 
  BarChart3, 
  Filter, 
  CheckSquare, 
  Square 
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, addMonths, subMonths, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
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
import { HeadcountEntry } from '@/lib/types';

const NAVES = ['Nave 04', 'Nave 84', 'Nave 82', 'Nave 101', 'Nave 109'];
const POSICIONES = [
  'Almacenista',
  'Seguidor',
  'Tractorista',
  'Montacarguista',
  'Supervisor',
  'Auxiliar Administrativo',
  'Jefe de área'
];

type ShiftData = { t1: number | "", t2: number | "", t3: number | "" };

export default function HeadcountDashboardPage() {
  const { records, saveHeadcount, isLoaded } = useHeadcountStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [selectedNave, setSelectedNave] = useState(NAVES[0]);
  const [chartNaveFilters, setChartNaveFilters] = useState<string[]>(NAVES);
  
  // Local state for editing
  const [localData, setLocalData] = useState<Record<string, { debe: ShiftData, es: ShiftData }>>({});
  const [localNotes, setLocalNotes] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      const record = records.find(r => r.month === selectedMonth && r.nave === selectedNave);
      if (record) {
        const migratedData: any = {};
        POSICIONES.forEach(pos => {
          const posData = record.data[pos];
          if (posData && typeof (posData.debe as any) === 'number') { // Detect and migrate old format
            migratedData[pos] = {
              debe: { t1: (posData.debe as any), t2: 0, t3: 0 },
              es: { t1: (posData.es as any), t2: 0, t3: 0 },
            };
          } else if (posData) {
            migratedData[pos] = posData;
          } else {
            migratedData[pos] = { debe: { t1: "", t2: "", t3: "" }, es: { t1: "", t2: "", t3: "" } };
          }
        });
        setLocalData(migratedData);
        setLocalNotes(record.notes || "");
        setLastUpdated(record.updatedAt);
      } else {
        // Initialize with empty strings for new record
        const initial: any = {};
        POSICIONES.forEach(pos => {
          initial[pos] = { debe: { t1: "", t2: "", t3: "" }, es: { t1: "", t2: "", t3: "" } };
        });
        setLocalData(initial);
        setLocalNotes("");
        setLastUpdated(null);
      }
    }
  }, [records, isLoaded, selectedMonth, selectedNave]);

  const shiftTotals = useMemo(() => {
    const initialTotals = {
      debe: { t1: 0, t2: 0, t3: 0 },
      es: { t1: 0, t2: 0, t3: 0 },
    };

    const totals = POSICIONES.reduce((acc, pos) => {
      const posData = localData[pos];
      if (!posData) return acc;

      acc.debe.t1 += Number(posData.debe?.t1 || 0);
      acc.debe.t2 += Number(posData.debe?.t2 || 0);
      acc.debe.t3 += Number(posData.debe?.t3 || 0);

      acc.es.t1 += Number(posData.es?.t1 || 0);
      acc.es.t2 += Number(posData.es?.t2 || 0);
      acc.es.t3 += Number(posData.es?.t3 || 0);

      return acc;
    }, initialTotals);

    const grandTotalDebe = totals.debe.t1 + totals.debe.t2 + totals.debe.t3;
    const grandTotalEs = totals.es.t1 + totals.es.t2 + totals.es.t3;

    return {
      debe: totals.debe,
      es: totals.es,
      diferencia: {
        t1: totals.es.t1 - totals.debe.t1,
        t2: totals.es.t2 - totals.debe.t2,
        t3: totals.es.t3 - totals.debe.t3,
      },
      grandTotal: {
        debe: grandTotalDebe,
        es: grandTotalEs,
        diferencia: grandTotalEs - grandTotalDebe,
      },
    };
  }, [localData]);


  // Data for the Chart (Aggregated based on filters)
  const chartData = useMemo(() => {
    if (!isLoaded) return [];

    const monthRecords = records.filter(r => r.month === selectedMonth && chartNaveFilters.includes(r.nave));
    
    return POSICIONES.map(pos => {
      let totalDebe = 0;
      let totalEs = 0;

      monthRecords.forEach(record => {
        const posData = record.data[pos];
        if (posData) {
          totalDebe += Number(posData.debe?.t1 || 0) + Number(posData.debe?.t2 || 0) + Number(posData.debe?.t3 || 0);
          totalEs += Number(posData.es?.t1 || 0) + Number(posData.es?.t2 || 0) + Number(posData.es?.t3 || 0);
        }
      });

      return {
        name: pos,
        debe: totalDebe,
        es: totalEs,
        diferencia: totalEs - totalDebe
      };
    });
  }, [records, isLoaded, selectedMonth, chartNaveFilters]);

  const handleInputChange = (posicion: string, field: 'debe' | 'es', shift: 't1' | 't2' | 't3', value: string) => {
    const num = value === "" ? "" : parseInt(value);
    setLocalData(prev => ({
      ...prev,
      [posicion]: {
        ...prev[posicion],
        [field]: {
          ...(prev[posicion]?.[field] || { t1: "", t2: "", t3: "" }),
          [shift]: num
        }
      }
    }));
  };

  const handleSave = () => {
    const storageData: Record<string, HeadcountEntry> = {};
    POSICIONES.forEach(pos => {
      const posData = localData[pos];
      storageData[pos] = {
        debe: {
          t1: Number(posData?.debe?.t1 || 0),
          t2: Number(posData?.debe?.t2 || 0),
          t3: Number(posData?.debe?.t3 || 0),
        },
        es: {
          t1: Number(posData?.es?.t1 || 0),
          t2: Number(posData?.es?.t2 || 0),
          t3: Number(posData?.es?.t3 || 0),
        }
      };
    });

    saveHeadcount(selectedMonth, selectedNave, storageData, localNotes);
    
    toast({
      title: "Estructura Guardada",
      description: `Se han actualizado los datos de ${selectedNave} para ${format(parseISO(selectedMonth + '-01'), 'MMMM yyyy', { locale: es })}.`,
    });
  };

  const changeMonth = (delta: number) => {
    const current = parseISO(selectedMonth + '-01');
    const next = delta > 0 ? addMonths(current, 1) : subMonths(current, 1);
    setSelectedMonth(format(next, 'yyyy-MM'));
  };

  const toggleNaveFilter = (nave: string) => {
    setChartNaveFilters(prev => 
      prev.includes(nave) ? prev.filter(n => n !== nave) : [...prev, nave]
    );
  };

  if (!isMounted || !isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const formattedDate = lastUpdated && isValid(parseISO(lastUpdated)) 
    ? format(parseISO(lastUpdated), 'dd MMM yyyy HH:mm', { locale: es }) 
    : 'No registrada';

  return (
    <div className="min-h-screen bg-background pb-24 md:max-w-md md:mx-auto">
      {/* Top Banner */}
      <div className="bg-slate-900 pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex items-center gap-3 relative z-10 mb-6">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
            <Briefcase className="text-white w-6 h-6" />
          </div>
          <div>
            <p className="text-white/70 text-xs font-medium">Gestión de Talento</p>
            <h1 className="text-white text-xl font-bold font-headline">Headcount (HC)</h1>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3 relative z-10">
          <div className="flex items-center justify-between bg-white/10 rounded-xl p-2 border border-white/20 backdrop-blur-sm">
            <Button variant="ghost" size="icon" onClick={() => changeMonth(-1)} className="text-white hover:bg-white/20 h-8 w-8">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Calendar className="h-4 w-4 opacity-70" />
              {format(parseISO(selectedMonth + '-01'), 'MMMM yyyy', { locale: es }).toUpperCase()}
            </div>
            <Button variant="ghost" size="icon" onClick={() => changeMonth(1)} className="text-white hover:bg-white/20 h-8 w-8">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Select value={selectedNave} onValueChange={setSelectedNave}>
            <SelectTrigger className="bg-white/10 border-white/20 text-white font-bold h-11 rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {NAVES.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="px-6 -mt-8 relative z-20 space-y-6">
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-700" />
              <h2 className="text-lg font-bold text-primary font-headline">Estructura de Personal</h2>
            </div>
            <Button 
              onClick={handleSave}
              size="sm"
              className="h-8 bg-slate-800 hover:bg-slate-900 text-[10px] font-bold gap-2 rounded-lg"
            >
              <Save className="w-3.5 h-3.5" />
              Guardar Todo
            </Button>
          </div>

          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-slate-50 border-b py-4">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-slate-600" />
                <CardTitle className="text-sm font-black text-slate-700 uppercase tracking-tight">Plantilla Autorizada</CardTitle>
              </div>
              <CardDescription className="text-[10px]">Actualiza el 'Debe' y el 'Es' para cada turno.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b">
                      <th className="p-3 text-[9px] font-black uppercase text-slate-900">Posición</th>
                      <th className="p-3 text-[9px] font-black uppercase text-center text-blue-600">Debe</th>
                      <th className="p-3 text-[9px] font-black uppercase text-center text-indigo-600">Es</th>
                      <th className="p-3 text-[9px] font-black uppercase text-center text-slate-600">Diferencia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {POSICIONES.map((pos) => {
                      const posData = localData[pos];
                      const diferenciaT1 = (Number(posData?.es?.t1 || 0) - Number(posData?.debe?.t1 || 0));
                      const diferenciaT2 = (Number(posData?.es?.t2 || 0) - Number(posData?.debe?.t2 || 0));
                      const diferenciaT3 = (Number(posData?.es?.t3 || 0) - Number(posData?.debe?.t3 || 0));

                      return (
                        <tr key={pos} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-2 text-[9px] font-bold text-slate-700 leading-tight w-[30%]">{pos}</td>
                          <td className="p-1 w-[25%]">
                             <div className="flex items-center justify-center">
                                <Input type="number" placeholder="T1" value={posData?.debe?.t1 ?? ""} onChange={(e) => handleInputChange(pos, 'debe', 't1', e.target.value)} className="h-7 text-center text-[9px] p-1 border-0 bg-transparent font-bold text-blue-700 focus-visible:ring-blue-500 w-full min-w-0 focus-visible:ring-1 focus-visible:ring-offset-0 rounded-sm" />
                                <span className="text-slate-400 mx-0.5">-</span>
                                <Input type="number" placeholder="T2" value={posData?.debe?.t2 ?? ""} onChange={(e) => handleInputChange(pos, 'debe', 't2', e.target.value)} className="h-7 text-center text-[9px] p-1 border-0 bg-transparent font-bold text-blue-700 focus-visible:ring-blue-500 w-full min-w-0 focus-visible:ring-1 focus-visible:ring-offset-0 rounded-sm" />
                                <span className="text-slate-400 mx-0.5">-</span>
                                <Input type="number" placeholder="T3" value={posData?.debe?.t3 ?? ""} onChange={(e) => handleInputChange(pos, 'debe', 't3', e.target.value)} className="h-7 text-center text-[9px] p-1 border-0 bg-transparent font-bold text-blue-700 focus-visible:ring-blue-500 w-full min-w-0 focus-visible:ring-1 focus-visible:ring-offset-0 rounded-sm" />
                             </div>
                          </td>
                          <td className="p-1 w-[25%]">
                             <div className="flex items-center justify-center">
                                <Input type="number" placeholder="T1" value={posData?.es?.t1 ?? ""} onChange={(e) => handleInputChange(pos, 'es', 't1', e.target.value)} className="h-7 text-center text-[9px] p-1 border-0 bg-transparent font-bold text-indigo-700 focus-visible:ring-indigo-500 w-full min-w-0 focus-visible:ring-1 focus-visible:ring-offset-0 rounded-sm" />
                                <span className="text-slate-400 mx-0.5">-</span>
                                <Input type="number" placeholder="T2" value={posData?.es?.t2 ?? ""} onChange={(e) => handleInputChange(pos, 'es', 't2', e.target.value)} className="h-7 text-center text-[9px] p-1 border-0 bg-transparent font-bold text-indigo-700 focus-visible:ring-indigo-500 w-full min-w-0 focus-visible:ring-1 focus-visible:ring-offset-0 rounded-sm" />
                                <span className="text-slate-400 mx-0.5">-</span>
                                <Input type="number" placeholder="T3" value={posData?.es?.t3 ?? ""} onChange={(e) => handleInputChange(pos, 'es', 't3', e.target.value)} className="h-7 text-center text-[9px] p-1 border-0 bg-transparent font-bold text-indigo-700 focus-visible:ring-indigo-500 w-full min-w-0 focus-visible:ring-1 focus-visible:ring-offset-0 rounded-sm" />
                             </div>
                          </td>
                          <td className="p-2 w-[20%] text-center">
                            <div className="h-7 flex items-center justify-center text-[10px] font-black">
                              <span className={cn(diferenciaT1 < 0 ? "text-red-600" : diferenciaT1 > 0 ? "text-green-600" : "text-slate-500")}>
                                {diferenciaT1 > 0 ? `+${diferenciaT1}` : diferenciaT1}
                              </span>
                              <span className="text-slate-400 mx-0.5">-</span>
                              <span className={cn(diferenciaT2 < 0 ? "text-red-600" : diferenciaT2 > 0 ? "text-green-600" : "text-slate-500")}>
                                {diferenciaT2 > 0 ? `+${diferenciaT2}` : diferenciaT2}
                              </span>
                              <span className="text-slate-400 mx-0.5">-</span>
                              <span className={cn(diferenciaT3 < 0 ? "text-red-600" : diferenciaT3 > 0 ? "text-green-600" : "text-slate-500")}>
                                {diferenciaT3 > 0 ? `+${diferenciaT3}` : diferenciaT3}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 border-t-2 border-slate-300">
                    <tr className="border-t">
                      <td className="p-2 text-[9px] font-black text-slate-900 uppercase">Totales x Turno</td>
                      <td className="p-2 text-center">
                         <div className="h-7 flex items-center justify-center text-[10px] font-black">
                           <span className="text-blue-700">{shiftTotals.debe.t1}</span>
                           <span className="text-slate-400 mx-1">-</span>
                           <span className="text-blue-700">{shiftTotals.debe.t2}</span>
                           <span className="text-slate-400 mx-1">-</span>
                           <span className="text-blue-700">{shiftTotals.debe.t3}</span>
                         </div>
                      </td>
                      <td className="p-2 text-center">
                         <div className="h-7 flex items-center justify-center text-[10px] font-black">
                           <span className="text-indigo-700">{shiftTotals.es.t1}</span>
                           <span className="text-slate-400 mx-1">-</span>
                           <span className="text-indigo-700">{shiftTotals.es.t2}</span>
                           <span className="text-slate-400 mx-1">-</span>
                           <span className="text-indigo-700">{shiftTotals.es.t3}</span>
                         </div>
                      </td>
                      <td className="p-2 text-center">
                        <div className="h-7 flex items-center justify-center text-[10px] font-black">
                          <span className={cn(shiftTotals.diferencia.t1 < 0 ? "text-red-700" : shiftTotals.diferencia.t1 > 0 ? "text-green-700" : "text-slate-600")}>
                            {shiftTotals.diferencia.t1 > 0 ? `+${shiftTotals.diferencia.t1}` : shiftTotals.diferencia.t1}
                          </span>
                           <span className="text-slate-400 mx-1">-</span>
                          <span className={cn(shiftTotals.diferencia.t2 < 0 ? "text-red-700" : shiftTotals.diferencia.t2 > 0 ? "text-green-700" : "text-slate-600")}>
                            {shiftTotals.diferencia.t2 > 0 ? `+${shiftTotals.diferencia.t2}` : shiftTotals.diferencia.t2}
                          </span>
                           <span className="text-slate-400 mx-1">-</span>
                          <span className={cn(shiftTotals.diferencia.t3 < 0 ? "text-red-700" : shiftTotals.diferencia.t3 > 0 ? "text-green-700" : "text-slate-600")}>
                            {shiftTotals.diferencia.t3 > 0 ? `+${shiftTotals.diferencia.t3}` : shiftTotals.diferencia.t3}
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr className="bg-slate-200 border-t-2 border-slate-300">
                      <td className="p-2 text-[9px] font-black text-slate-900 uppercase">Total General</td>
                      <td className="p-2 text-base font-black text-center text-blue-700">{shiftTotals.grandTotal.debe}</td>
                      <td className="p-2 text-base font-black text-center text-indigo-700">{shiftTotals.grandTotal.es}</td>
                      <td className="p-2 text-center">
                        <div className={cn(
                          "h-9 flex items-center justify-center rounded-lg font-black text-lg border",
                          shiftTotals.grandTotal.diferencia < 0 ? "bg-red-200 text-red-800 border-red-300" : 
                          shiftTotals.grandTotal.diferencia > 0 ? "bg-green-200 text-green-800 border-green-300" : 
                          "bg-slate-300 text-slate-700 border-slate-400"
                        )}>
                          {shiftTotals.grandTotal.diferencia > 0 ? `+${shiftTotals.grandTotal.diferencia}` : shiftTotals.grandTotal.diferencia}
                        </div>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Monthly Comments Section */}
          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-indigo-50/30 border-b py-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                <CardTitle className="text-sm font-black text-indigo-700 uppercase tracking-tight">Comentarios del Mes</CardTitle>
              </div>
              <CardDescription className="text-[10px]">Registro de movimientos o incidencias específicas.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="notes" className="text-[10px] uppercase font-bold text-muted-foreground">Observaciones / Ajustes</Label>
                <Textarea 
                  id="notes"
                  placeholder="Ej: Nave 4 se necesita el cambio de puesto de Juan Pérez que pasa a ser supervisor."
                  value={localNotes}
                  onChange={(e) => setLocalNotes(e.target.value)}
                  className="min-h-[100px] text-xs resize-none border-indigo-100 focus-visible:ring-indigo-500"
                />
              </div>
              
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-[9px] font-bold text-slate-500">
                  <Clock className="w-3 h-3" />
                  Actualizado: {formattedDate}
                </div>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="h-7 text-[9px] font-black uppercase text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                  onClick={handleSave}
                >
                  Guardar Comentario
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* GRAPHICAL SUMMARY SECTION */}
          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-slate-900 text-white py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-400" />
                  <CardTitle className="text-sm font-black uppercase tracking-tight">Resumen Gráfico</CardTitle>
                </div>
                
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="h-7 text-[9px] bg-white/10 border-white/20 text-white font-bold gap-2">
                      <Filter className="h-3 w-3" />
                      Filtrar Naves ({chartNaveFilters.length})
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-2" align="end">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b">
                        <span className="text-[10px] font-black uppercase">Ubicaciones</span>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 text-[9px] px-2"
                          onClick={() => setChartNaveFilters(NAVES)}
                        >
                          Todas
                        </Button>
                      </div>
                      {NAVES.map((nave) => (
                        <div key={nave} className="flex items-center space-x-2 p-1 hover:bg-slate-50 rounded">
                          <Checkbox 
                            id={`chart-nave-${nave}`} 
                            checked={chartNaveFilters.includes(nave)}
                            onCheckedChange={() => toggleNaveFilter(nave)}
                          />
                          <label 
                            htmlFor={`chart-nave-${nave}`}
                            className="text-xs font-bold leading-none cursor-pointer flex-1"
                          >
                            {nave}
                          </label>
                        </div>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
              <CardDescription className="text-[10px] text-slate-400">Total acumulado de naves seleccionadas para {selectedMonth}.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-6">
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={chartData} 
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                    <XAxis type="number" hide />
                    <YAxis 
                      dataKey="name" 
                      type="category" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 9, fontWeight: 700, fill: '#64748b' }}
                      width={80}
                    />
                    <Tooltip 
                      cursor={{fill: '#f8fafc'}}
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: '1px solid #e2e8f0', 
                        fontSize: '11px',
                        fontWeight: 'bold'
                      }}
                    />
                    <Legend 
                      verticalAlign="top" 
                      align="right" 
                      iconType="circle"
                      wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', paddingBottom: '20px' }}
                    />
                    <Bar 
                      dataKey="debe" 
                      name="Debe (Objetivo)" 
                      fill="#3b82f6" 
                      radius={[0, 4, 4, 0]} 
                      barSize={12} 
                    />
                    <Bar 
                      dataKey="es" 
                      name="Es (Real)" 
                      fill="#6366f1" 
                      radius={[0, 4, 4, 0]} 
                      barSize={12} 
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                 {chartData.map(item => (
                   <div key={item.name} className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col">
                      <span className="text-[8px] font-black text-slate-500 uppercase truncate mb-1">{item.name}</span>
                      <div className="flex justify-between items-center">
                        <span className={cn(
                          "text-[10px] font-black",
                          item.diferencia < 0 ? "text-red-600" : 
                          item.diferencia > 0 ? "text-green-600" : "text-slate-400"
                        )}>
                          {item.diferencia > 0 ? `+${item.diferencia}` : item.diferencia}
                        </span>
                        <div className="flex gap-2">
                           <span className="text-[9px] font-bold text-slate-400">D:{item.debe}</span>
                           <span className="text-[9px] font-bold text-slate-400">E:{item.es}</span>
                        </div>
                      </div>
                   </div>
                 ))}
              </div>
            </CardContent>
          </Card>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex gap-3 items-start shadow-sm">
            <Info className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-snug">
              Este cuadro permite el control mensual de la estructura. La información se guarda de manera histórica, lo que permite auditar cambios de personal mes a mes en este dispositivo.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
