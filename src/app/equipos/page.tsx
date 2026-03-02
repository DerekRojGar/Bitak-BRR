
"use client"

import { useState, useEffect, useMemo } from 'react';
import { useEquiposStore } from '@/lib/equipos-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Truck, 
  Loader2, 
  Save, 
  Info, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  MessageSquare, 
  Clock, 
  BarChart3,
  FileSpreadsheet
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, addMonths, subMonths, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { EquipoMovilEntry } from '@/lib/types';
import { exportEquiposToCSV } from '@/lib/export-utils';

const NAVES = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
const EQUIPOS = [
  'Montacargas Gas',
  'Montacargas Eléctrico',
  'Tractor Harlan',
  'Tractor Motrec',
  'Hyster H.Pie',
  'Hwagen'
];

export default function EquiposDashboardPage() {
  const { records, saveEquipos, isLoaded } = useEquiposStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [selectedNave, setSelectedNave] = useState(NAVES[0]);
  
  const [localData, setLocalData] = useState<Record<string, { debe: number | "", es: number | "" }>>({});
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
        const monthRecords = records.filter(r => r.month === selectedMonth && r.nave !== 'Todos');
        let targetRecords = monthRecords;
        let carried = false;

        if (monthRecords.length === 0) {
          const allMonths = Array.from(new Set(records.map(r => r.month))).sort((a, b) => b.localeCompare(a));
          const lastMonthWithData = allMonths.find(m => m < selectedMonth);
          if (lastMonthWithData) {
            targetRecords = records.filter(r => r.month === lastMonthWithData && r.nave !== 'Todos');
            carried = true;
          }
        }

        const aggregated: any = {};
        EQUIPOS.forEach(eq => {
          aggregated[eq] = { debe: 0, es: 0 };
          targetRecords.forEach(record => {
            const eqData = record.data[eq];
            if (eqData) {
              aggregated[eq].debe += Number(eqData.debe || 0);
              aggregated[eq].es += Number(eqData.es || 0);
            }
          });
        });

        setLocalData(aggregated);
        setLocalNotes(carried ? "Suma proyectada basada en el mes anterior." : "Resumen total consolidado de todas las naves.");
        setLastUpdated(null);
        setIsCarriedOver(carried);
        return;
      }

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
        EQUIPOS.forEach(eq => {
          const eqData = targetRecord!.data[eq];
          const toInput = (val: any) => val === null || val === undefined ? "" : val;
          loadedData[eq] = {
            debe: toInput(eqData?.debe),
            es: toInput(eqData?.es)
          };
        });
        setLocalData(loadedData);
        setLocalNotes(carried ? "" : (targetRecord.notes || ""));
        setLastUpdated(carried ? null : targetRecord.updatedAt);
        setIsCarriedOver(carried);
      } else {
        const initial: any = {};
        EQUIPOS.forEach(eq => {
          initial[eq] = { debe: "", es: "" };
        });
        setLocalData(initial);
        setLocalNotes("");
        setLastUpdated(null);
        setIsCarriedOver(false);
      }
    }
  }, [records, isLoaded, selectedMonth, selectedNave]);

  const totals = useMemo(() => {
    let grandDebe = 0;
    let grandEs = 0;

    EQUIPOS.forEach(eq => {
      const data = localData[eq];
      if (data) {
        grandDebe += Number(data.debe || 0);
        grandEs += Number(data.es || 0);
      }
    });

    return {
      debe: grandDebe,
      es: grandEs,
      diferencia: grandEs - grandDebe
    };
  }, [localData]);

  const handleInputChange = (eq: string, field: 'debe' | 'es', value: string) => {
    if (isReadOnly) return;
    const num = value === "" ? "" : parseInt(value);
    setLocalData(prev => ({
      ...prev,
      [eq]: {
        ...prev[eq],
        [field]: num
      }
    }));
  };

  const handleSave = () => {
    if (isReadOnly) return;
    const storageData: Record<string, EquipoMovilEntry> = {};
    EQUIPOS.forEach(eq => {
      const eqData = localData[eq];
      storageData[eq] = {
        debe: eqData?.debe === "" ? null : Number(eqData.debe),
        es: eqData?.es === "" ? null : Number(eqData.es)
      };
    });

    saveEquipos(selectedMonth, selectedNave, storageData, localNotes);
    
    toast({
      title: "Inventario Guardado",
      description: `Se han actualizado los equipos de ${selectedNave} para ${format(parseISO(selectedMonth + '-01'), 'MMMM yyyy', { locale: es })}.`,
    });
  };

  const handleExportExcel = () => {
    const toExport = isReadOnly ? records.filter(r => r.month === selectedMonth) : records.filter(r => r.month === selectedMonth && r.nave === selectedNave);
    exportEquiposToCSV(toExport);
  };

  const changeMonth = (delta: number) => {
    const current = parseISO(selectedMonth + '-01');
    const next = delta > 0 ? addMonths(current, 1) : subMonths(current, 1);
    setSelectedMonth(format(next, 'yyyy-MM'));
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
      <div className="bg-slate-800 pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex justify-between items-center relative z-10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Truck className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium">Inventario de Flota</p>
              <h1 className="text-white text-xl font-bold font-headline">Equipos Móviles</h1>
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
              <Truck className="w-5 h-5 text-slate-700" />
              <h2 className="text-lg font-bold text-primary font-headline">Estructura de Flota</h2>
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
               <div className="text-[10px] font-black text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100 flex items-center gap-1.5 shadow-sm">
                 <BarChart3 className="w-3 h-3" /> Resumen Global
               </div>
            )}
          </div>

          {isCarriedOver && (
            <div className="bg-blue-50 border border-blue-200 p-2.5 rounded-xl flex items-center gap-2 mb-2">
              <Info className="h-4 w-4 text-blue-600 shrink-0" />
              <p className="text-[10px] font-bold text-blue-800 leading-tight">
                {isReadOnly 
                  ? "Suma calculada basada en el último mes con información." 
                  : "Inventario cargado del mes anterior como plantilla."}
              </p>
            </div>
          )}

          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-slate-50 border-b py-3 px-4">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-slate-600" />
                <CardTitle className="text-[9px] font-black text-slate-700 uppercase tracking-tight">Equipos x Ubicación (Debe - Es)</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse table-fixed">
                  <thead>
                    <tr className="bg-slate-50/50 border-b">
                      <th className="p-2 text-[8px] font-black uppercase text-slate-900 w-[40%]">Equipo</th>
                      <th className="p-2 text-[8px] font-black uppercase text-center text-blue-600 w-[20%]">Debe</th>
                      <th className="p-2 text-[8px] font-black uppercase text-center text-indigo-600 w-[20%]">Es</th>
                      <th className="p-2 text-[8px] font-black uppercase text-center text-slate-600 w-[20%]">Dif.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {EQUIPOS.map((eq) => {
                      const data = localData[eq];
                      const diff = Number(data?.es || 0) - Number(data?.debe || 0);

                      return (
                        <tr key={eq} className="hover:bg-slate-50/50 transition-colors">
                          <td className="p-2 text-[9px] font-bold text-slate-700 leading-tight truncate">{eq}</td>
                          <td className="p-0">
                             <Input 
                                type="number" 
                                value={data?.debe ?? ""} 
                                onChange={(e) => handleInputChange(eq, 'debe', e.target.value)} 
                                readOnly={isReadOnly} 
                                className={cn("h-10 text-center text-[10px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-blue-700")} 
                                placeholder="0"
                             />
                          </td>
                          <td className="p-0">
                             <Input 
                                type="number" 
                                value={data?.es ?? ""} 
                                onChange={(e) => handleInputChange(eq, 'es', e.target.value)} 
                                readOnly={isReadOnly} 
                                className={cn("h-10 text-center text-[10px] p-0 border-0 bg-transparent focus:ring-0 w-full", isReadOnly ? "font-bold text-slate-900" : "text-indigo-700")} 
                                placeholder="0"
                             />
                          </td>
                          <td className="p-2 text-center">
                            <div className={cn(
                              "text-[10px] font-black",
                              diff < 0 ? "text-red-600" : diff > 0 ? "text-green-600" : "text-slate-400"
                            )}>
                              {diff > 0 ? `+${diff}` : diff}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-100 border-t-2 border-slate-300">
                    <tr className="bg-slate-200 border-t-2 border-slate-300">
                      <td className="p-2 text-[9px] font-black text-slate-900 uppercase">Total General</td>
                      <td className="p-2 text-xs font-black text-center text-blue-700">{totals.debe}</td>
                      <td className="p-2 text-xs font-black text-center text-indigo-700">{totals.es}</td>
                      <td className="p-2 text-center">
                        <div className={cn(
                          "h-8 flex items-center justify-center rounded-lg font-black text-xs",
                          totals.diferencia < 0 ? "bg-red-100 text-red-800" : 
                          totals.diferencia > 0 ? "bg-green-100 text-green-800" : 
                          "bg-slate-300 text-slate-700"
                        )}>
                          {totals.diferencia > 0 ? `+${totals.diferencia}` : totals.diferencia}
                        </div>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-slate-800 text-white py-3">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-slate-400" />
                <CardTitle className="text-[10px] font-black uppercase tracking-tight">Notas del Mes</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-4 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="notes" className="text-[9px] uppercase font-bold text-muted-foreground">Observaciones / Estatus de Equipos</Label>
                <Textarea 
                  id="notes"
                  placeholder="Ej: El montacargas de Nave 84 está en mantenimiento preventivo."
                  value={localNotes}
                  onChange={(e) => setLocalNotes(e.target.value)}
                  readOnly={isReadOnly}
                  className="min-h-[80px] text-xs resize-none border-slate-200 focus-visible:ring-slate-500"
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
                    className="h-7 text-[9px] font-black uppercase text-slate-600 hover:text-slate-800 hover:bg-slate-50"
                    onClick={handleSave}
                  >
                    Guardar Notas
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex gap-3 items-start shadow-sm">
            <Info className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
            <p className="text-[10px] text-muted-foreground leading-snug">
              {isReadOnly 
                ? "La vista 'Todos' consolida el inventario de todas las naves registradas."
                : "La información del mes anterior se carga automáticamente como base para el mes actual."}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
