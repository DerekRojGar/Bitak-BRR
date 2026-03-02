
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
  Square,
  FileSpreadsheet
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
import { exportHeadcountToCSV } from '@/lib/export-utils';

const NAVES = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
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
  const [chartNaveFilters, setChartNaveFilters] = useState<string[]>(NAVES.filter(n => n !== 'Todos'));
  
  const [localData, setLocalData] = useState<Record<string, { debe: ShiftData, es: ShiftData }>>({});
  const [localNotes, setLocalNotes] = useState("");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [isCarriedOver, setIsCarriedOver] = useState(false);

  const isReadOnly = selectedNave === 'Todos';

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      if (selectedNave === 'Todos') {
        // Lógica de Agregación para "Todos"
        const monthRecords = records.filter(r => r.month === selectedMonth && r.nave !== 'Todos');
        
        let targetRecords = monthRecords;
        let carried = false;

        // Si no hay datos este mes, buscar el último mes que tenga CUALQUIER dato para proyectar la suma
        if (monthRecords.length === 0) {
          const allMonths = Array.from(new Set(records.map(r => r.month))).sort((a, b) => b.localeCompare(a));
          const lastMonthWithData = allMonths.find(m => m < selectedMonth);
          
          if (lastMonthWithData) {
            targetRecords = records.filter(r => r.month === lastMonthWithData && r.nave !== 'Todos');
            carried = true;
          }
        }

        const aggregated: any = {};
        POSICIONES.forEach(pos => {
          aggregated[pos] = {
            debe: { t1: 0, t2: 0, t3: 0 },
            es: { t1: 0, t2: 0, t3: 0 }
          };
          targetRecords.forEach(record => {
            const posData = record.data[pos];
            if (posData) {
              aggregated[pos].debe.t1 += Number(posData.debe?.t1 || 0);
              aggregated[pos].debe.t2 += Number(posData.debe?.t2 || 0);
              aggregated[pos].debe.t3 += Number(posData.debe?.t3 || 0);
              aggregated[pos].es.t1 += Number(posData.es?.t1 || 0);
              aggregated[pos].es.t2 += Number(posData.es?.t2 || 0);
              aggregated[pos].es.t3 += Number(posData.es?.t3 || 0);
            }
          });
        });

        setLocalData(aggregated);
        setLocalNotes(carried ? "Suma proyectada basada en el mes anterior." : "Resumen total consolidado de todas las naves.");
        setLastUpdated(null);
        setIsCarriedOver(carried);
        return;
      }

      // Lógica Normal para naves individuales
      const record = records.find(r => r.month === selectedMonth && r.nave === selectedNave);
      let targetRecord = record;
      let carried = false;

      if (!record) {
        const previousRecords = records
          .filter(r => r.nave === selectedNave && r.month < selectedMonth)
          .sort((a, b) => b.month.localeCompare(a.month));
        
        if (previousRecords.length > 0) {
          targetRecord = previousRecords[0];
          carried = true;
        }
      }

      if (targetRecord) {
        const loadedData: any = {};
        POSICIONES.forEach(pos => {
          const posData = targetRecord!.data[pos];
          const toInput = (val: any) => val === null || val === undefined ? "" : val;
          
          loadedData[pos] = {
            debe: {
              t1: toInput(posData?.debe?.t1),
              t2: toInput(posData?.debe?.t2),
              t3: toInput(posData?.debe?.t3),
            },
            es: {
              t1: toInput(posData?.es?.t1),
              t2: toInput(posData?.es?.t2),
              t3: toInput(posData?.es?.t3),
            }
          };
        });
        setLocalData(loadedData);
        setLocalNotes(carried ? "" : (targetRecord.notes || ""));
        setLastUpdated(carried ? null : targetRecord.updatedAt);
        setIsCarriedOver(carried);
      } else {
        const initial: any = {};
        POSICIONES.forEach(pos => {
          initial[pos] = { debe: { t1: "", t2: "", t3: "" }, es: { t1: "", t2: "", t3: "" } };
        });
        setLocalData(initial);
        setLocalNotes("");
        setLastUpdated(null);
        setIsCarriedOver(false);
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
    if (isReadOnly) return;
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
    if (isReadOnly) return;
    const storageData: Record<string, HeadcountEntry> = {};
    POSICIONES.forEach(pos => {
      const posData = localData[pos];
      storageData[pos] = {
        debe: {
          t1: posData?.debe?.t1 === "" ? null : Number(posData.debe.t1),
          t2: posData?.debe?.t2 === "" ? null : Number(posData.debe.t2),
          t3: posData?.debe?.t3 === "" ? null : Number(posData.debe.t3),
        },
        es: {
          t1: posData?.es?.t1 === "" ? null : Number(posData.es.t1),
          t2: posData?.es?.t2 === "" ? null : Number(posData.es.t2),
          t3: posData?.es?.t3 === "" ? null : Number(posData.es.t3),
        }
      };
    });

    saveHeadcount(selectedMonth, selectedNave, storageData, localNotes);
    
    toast({
      title: "Estructura Guardada",
      description: `Se han actualizado los datos de ${selectedNave} para ${format(parseISO(selectedMonth + '-01'), 'MMMM yyyy', { locale: es })}.`,
    });
  };

  const handleExportExcel = () => {
    const toExport = isReadOnly ? records.filter(r => r.month === selectedMonth) : records.filter(r => r.month === selectedMonth && r.nave === selectedNave);
    exportHeadcountToCSV(toExport);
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
    : isCarriedOver ? 'Plantilla proyectada' : 'Sin cambios en este mes';

  return (
    <div className="min-h-screen bg-background pb-24 md:max-w-md md:mx-auto">
      <div className="bg-slate-900 pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex justify-between items-center relative z-10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Briefcase className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium">Gestión de Talento</p>
              <h1 className="text-white text-xl font-bold font-headline">Headcount (HC)</h1>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleExportExcel}
            className="h-8 w-8 p-0 bg-white/10 text-white hover:bg-white/20 border border-white/20 rounded-full"
            disabled={records.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
        </div>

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
            {!isReadOnly && (
              <Button 
                onClick={handleSave}
                size="sm"
                className="h-8 bg-slate-800 hover:bg-slate-900 text-[10px] font-bold gap-2 rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                {lastUpdated ? 'Actualizar' : 'Guardar'}
              </Button>
            )}
            {isReadOnly && (
               <div className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100 flex items-center gap-1.5 shadow-sm">
                 <BarChart3 className="w-3 h-3" /> Resumen Global
               </div>
            )}
          </div>

          {isCarriedOver && (
            <div className="bg-blue-50 border border-blue-200 p-2.5 rounded-xl flex items-center gap-2 mb-2 animate-in fade-in slide-in-from-top-1">
              <Info className="h-4 w-4 text-blue-600 shrink-0" />
              <p className="text-[10px] font-bold text-blue-800 leading-tight">
                {isReadOnly 
                  ? "Suma calculada basada en el último mes con información." 
                  : "Plantilla cargada del mes anterior. Presiona 'Guardar' para confirmar."}
              </p>
            </div>
          )}

          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-slate-50 border-b py-3 px-4">
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-slate-600" />
                <CardTitle className="text-[9px] font-black text-slate-700 uppercase tracking-tight">Plantilla x Turno (T1-T2-T3)</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead>
                    <tr className="bg-slate-50/50 border-b">
                      <th className="p-2 text-[8px] font-black uppercase text-slate-900 w-[28%]">Posición</th>
                      <th className="p-2 text-[8px] font-black uppercase text-center text-blue-600 w-[25%]">Debe</th>
                      <th className="p-2 text-[8px] font-black uppercase text-center text-indigo-600 w-[25%]">Es</th>
                      <th className="p-2 text-[8px] font-black uppercase text-center text-slate-600 w-[22%]">Dif.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {POSICIONES.map((pos) => {
                      const posData = localData[pos];
                      const d1 = Number(posData?.es?.t1 || 0) - Number(posData?.debe?.t1 || 0);
                      const d2 = Number(posData?.es?.t2 || 0) - Number(posData?.debe?.t2 || 0);
                      const d3 = Number(posData?.es?.t3 || 0) - Number(posData?.debe?.t3 || 0);

                      const diff = (val: number) => val > 0 ? `+${val}` : val;
                      const diffColor = (val: number) => val < 0 ? "text-red-600" : val > 0 ? "text-green-600" : "text-slate-400";

                      return (
                        <tr key={pos} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-2 text-[9px] font-bold text-slate-700 leading-tight truncate">{pos}</td>
                          <td className="p-0">
                             <div className="flex items-center justify-center h-10 gap-x-0.5">
                                <Input type="number" value={posData?.debe?.t1 ?? ""} onChange={(e) => handleInputChange(pos, 'debe', 't1', e.target.value)} readOnly={isReadOnly} className={cn("h-full text-center text-[9px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-blue-700")} />
                                <span className="text-slate-300">-</span>
                                <Input type="number" value={posData?.debe?.t2 ?? ""} onChange={(e) => handleInputChange(pos, 'debe', 't2', e.target.value)} readOnly={isReadOnly} className={cn("h-full text-center text-[9px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-blue-700")} />
                                <span className="text-slate-300">-</span>
                                <Input type="number" value={posData?.debe?.t3 ?? ""} onChange={(e) => handleInputChange(pos, 'debe', 't3', e.target.value)} readOnly={isReadOnly} className={cn("h-full text-center text-[9px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-blue-700")} />
                             </div>
                          </td>
                          <td className="p-0">
                             <div className="flex items-center justify-center h-10 gap-x-0.5">
                                <Input type="number" value={posData?.es?.t1 ?? ""} onChange={(e) => handleInputChange(pos, 'es', 't1', e.target.value)} readOnly={isReadOnly} className={cn("h-full text-center text-[9px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-indigo-700")} />
                                <span className="text-slate-300">-</span>
                                <Input type="number" value={posData?.es?.t2 ?? ""} onChange={(e) => handleInputChange(pos, 'es', 't2', e.target.value)} readOnly={isReadOnly} className={cn("h-full text-center text-[9px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-indigo-700")} />
                                <span className="text-slate-300">-</span>
                                <Input type="number" value={posData?.es?.t3 ?? ""} onChange={(e) => handleInputChange(pos, 'es', 't3', e.target.value)} readOnly={isReadOnly} className={cn("h-full text-center text-[9px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-indigo-700")} />
                             </div>
                          </td>
                          <td className="p-2 text-center">
                            <div className="flex items-center justify-center text-[8px] font-black h-10 whitespace-nowrap gap-x-0.5">
                              <span className={cn(diffColor(d1))}>{diff(d1)}</span>
                              <span className="text-slate-300">-</span>
                              <span className={cn(diffColor(d2))}>{diff(d2)}</span>
                              <span className="text-slate-300">-</span>
                              <span className={cn(diffColor(d3))}>{diff(d3)}</span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 border-t-2 border-slate-300">
                    <tr className="border-t">
                      <td className="p-2 text-[8px] font-black text-slate-900 uppercase">Totales x Turno</td>
                      <td className="p-2 text-center">
                         <div className="h-7 flex items-center justify-center text-[9px] font-black gap-x-1">
                           <span className="text-blue-700">{shiftTotals.debe.t1}</span>
                           <span className="text-slate-400">-</span>
                           <span className="text-blue-700">{shiftTotals.debe.t2}</span>
                           <span className="text-slate-400">-</span>
                           <span className="text-blue-700">{shiftTotals.debe.t3}</span>
                         </div>
                      </td>
                      <td className="p-2 text-center">
                         <div className="h-7 flex items-center justify-center text-[9px] font-black gap-x-1">
                           <span className="text-indigo-700">{shiftTotals.es.t1}</span>
                           <span className="text-slate-400">-</span>
                           <span className="text-indigo-700">{shiftTotals.es.t2}</span>
                           <span className="text-slate-400">-</span>
                           <span className="text-indigo-700">{shiftTotals.es.t3}</span>
                         </div>
                      </td>
                      <td className="p-2 text-center">
                        <div className="h-7 flex items-center justify-center text-[8px] font-black gap-x-1">
                          <span className={cn(shiftTotals.diferencia.t1 < 0 ? "text-red-700" : shiftTotals.diferencia.t1 > 0 ? "text-green-700" : "text-slate-600")}>
                            {shiftTotals.diferencia.t1 > 0 ? `+${shiftTotals.diferencia.t1}` : shiftTotals.diferencia.t1}
                          </span>
                           <span className="text-slate-400">-</span>
                          <span className={cn(shiftTotals.diferencia.t2 < 0 ? "text-red-700" : shiftTotals.diferencia.t2 > 0 ? "text-green-700" : "text-slate-600")}>
                            {shiftTotals.diferencia.t2 > 0 ? `+${shiftTotals.diferencia.t2}` : shiftTotals.diferencia.t2}
                          </span>
                           <span className="text-slate-400">-</span>
                          <span className={cn(shiftTotals.diferencia.t3 < 0 ? "text-red-700" : shiftTotals.diferencia.t3 > 0 ? "text-green-700" : "text-slate-600")}>
                            {shiftTotals.diferencia.t3 > 0 ? `+${shiftTotals.diferencia.t3}` : shiftTotals.diferencia.t3}
                          </span>
                        </div>
                      </td>
                    </tr>
                    <tr className="bg-slate-200 border-t-2 border-slate-300">
                      <td className="p-2 text-[9px] font-black text-slate-900 uppercase">Total General</td>
                      <td className="p-2 text-xs font-black text-center text-blue-700">{shiftTotals.grandTotal.debe}</td>
                      <td className="p-2 text-xs font-black text-center text-indigo-700">{shiftTotals.grandTotal.es}</td>
                      <td className="p-2 text-center">
                        <div className={cn(
                          "h-8 flex items-center justify-center rounded-lg font-black text-xs",
                          shiftTotals.grandTotal.diferencia < 0 ? "bg-red-100 text-red-800" : 
                          shiftTotals.grandTotal.diferencia > 0 ? "bg-green-100 text-green-800" : 
                          "bg-slate-300 text-slate-700"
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

          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-indigo-50/30 border-b py-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-600" />
                <CardTitle className="text-[10px] font-black text-indigo-700 uppercase tracking-tight">Comentarios del Mes</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="notes" className="text-[9px] uppercase font-bold text-muted-foreground">Observaciones / Ajustes</Label>
                <Textarea 
                  id="notes"
                  placeholder="Ej: Nave 4 se necesita el cambio de puesto de Juan Pérez que pasa a ser supervisor."
                  value={localNotes}
                  onChange={(e) => setLocalNotes(e.target.value)}
                  readOnly={isReadOnly}
                  className="min-h-[80px] text-xs resize-none border-indigo-100 focus-visible:ring-indigo-500"
                />
              </div>
              
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5 text-[8px] font-bold text-slate-500">
                  <Clock className="w-3 h-3" />
                  Actualizado: {formattedDate}
                </div>
                {!isReadOnly && (
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="h-7 text-[9px] font-black uppercase text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
                    onClick={handleSave}
                  >
                    Guardar
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-slate-900 text-white py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-indigo-400" />
                  <CardTitle className="text-xs font-black uppercase tracking-tight">Resumen Gráfico</CardTitle>
                </div>
                
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="h-7 text-[8px] bg-white/10 border-white/20 text-white font-bold gap-2">
                      <Filter className="h-3 w-3" />
                      Filtro ({chartNaveFilters.length})
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[200px] p-2" align="end">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between pb-2 mb-2 border-b">
                        <span className="text-[9px] font-black uppercase">Ubicaciones</span>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-6 text-[8px] px-2"
                          onClick={() => setChartNaveFilters(NAVES.filter(n => n !== 'Todos'))}
                        >
                          Todas
                        </Button>
                      </div>
                      {NAVES.filter(n => n !== 'Todos').map((nave) => (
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
              <CardDescription className="text-[9px] text-slate-400">Total acumulado de naves seleccionadas.</CardDescription>
            </CardHeader>
            <CardContent className="p-4 pt-6">
              <div className="h-[250px] w-full">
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
                      tick={{ fontSize: 8, fontWeight: 700, fill: '#64748b' }}
                      width={80}
                    />
                    <Tooltip 
                      cursor={{fill: '#f8fafc'}}
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: '1px solid #e2e8f0', 
                        fontSize: '10px',
                        fontWeight: 'bold'
                      }}
                    />
                    <Legend 
                      verticalAlign="top" 
                      align="right" 
                      iconType="circle"
                      wrapperStyle={{ fontSize: '9px', fontWeight: 'bold', paddingBottom: '20px' }}
                    />
                    <Bar 
                      dataKey="debe" 
                      name="Debe" 
                      fill="#3b82f6" 
                      radius={[0, 4, 4, 0]} 
                      barSize={10} 
                    />
                    <Bar 
                      dataKey="es" 
                      name="Es" 
                      fill="#6366f1" 
                      radius={[0, 4, 4, 0]} 
                      barSize={10} 
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                 {chartData.map(item => (
                   <div key={item.name} className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex flex-col">
                      <span className="text-[7px] font-black text-slate-500 uppercase truncate mb-1">{item.name}</span>
                      <div className="flex justify-between items-center">
                        <span className={cn(
                          "text-[9px] font-black",
                          item.diferencia < 0 ? "text-red-600" : 
                          item.diferencia > 0 ? "text-green-600" : "text-slate-400"
                        )}>
                          {item.diferencia > 0 ? `+${item.diferencia}` : item.diferencia}
                        </span>
                        <div className="flex gap-1.5">
                           <span className="text-[8px] font-bold text-slate-400">D:{item.debe}</span>
                           <span className="text-[8px] font-bold text-slate-400">E:{item.es}</span>
                        </div>
                      </div>
                   </div>
                 ))}
              </div>
            </CardContent>
          </Card>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex gap-3 items-start shadow-sm">
            <Info className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
            <p className="text-[10px] text-muted-foreground leading-snug">
              {isReadOnly 
                ? "La vista 'Todos' es un resumen calculado de todas las naves. Para editar, selecciona una nave específica."
                : "Al cambiar de mes, se cargará la última información guardada como plantilla. Los cambios se guardan localmente."}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
