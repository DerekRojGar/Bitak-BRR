
"use client"

import { useState, useEffect } from 'react';
import { useKpiStore } from '@/lib/kpi-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { BarChart3, Loader2, Save, Info, Target, LayoutGrid, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { exportKpisToCSV } from '@/lib/export-utils';

const DEFAULT_KPIS = [
  { nave: 'Nave 04', verde: '300 a 250', amarillo: '245 a 220', rojo: '230 a 200' },
  { nave: 'Nave 84', verde: '450 a 350', amarillo: '349 a 273', rojo: '272' },
  { nave: 'Nave 82', verde: '300 a 250', amarillo: '245 a 220', rojo: '230 a 200' },
  { nave: 'Nave 101', verde: '194 a 126', amarillo: '125 a 69', rojo: '68' },
  { nave: 'Nave 109', verde: '40 a 26', amarillo: '25 a 14', rojo: '13' }
];

export default function KpiDashboardPage() {
  const { kpis, updateKpi, isLoaded } = useKpiStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  
  // Local state for editing all naves
  const [localData, setLocalData] = useState(DEFAULT_KPIS);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded && kpis.length > 0) {
      const mergedData = DEFAULT_KPIS.map(def => {
        const stored = kpis.find(k => k.nave === def.nave);
        return stored ? {
          nave: stored.nave,
          verde: stored.verde,
          amarillo: stored.amarillo,
          rojo: stored.rojo
        } : def;
      });
      setLocalData(mergedData);
    }
  }, [kpis, isLoaded]);

  const handleInputChange = (index: number, field: 'verde' | 'amarillo' | 'rojo', value: string) => {
    const newData = [...localData];
    newData[index][field] = value;
    setLocalData(newData);
  };

  const handleSaveAll = () => {
    localData.forEach(item => {
      updateKpi(item.nave, {
        verde: item.verde,
        amarillo: item.amarillo,
        rojo: item.rojo
      });
    });
    
    toast({
      title: "Configuración Guardada",
      description: "Todos los rangos de KPI se han actualizado localmente.",
    });
  };

  const handleExportExcel = () => {
    exportKpisToCSV(kpis);
  };

  if (!isMounted || !isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24 md:max-w-md md:mx-auto">
      {/* Top Banner */}
      <div className="bg-indigo-900 pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex justify-between items-center relative z-10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <BarChart3 className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium">Panel de Control</p>
              <h1 className="text-white text-xl font-bold font-headline">Indicadores KPI</h1>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleExportExcel}
            className="h-8 w-8 p-0 bg-white/10 text-white hover:bg-white/20 border border-white/20 rounded-full"
            disabled={kpis.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="px-6 -mt-8 relative z-20 space-y-6">
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-700" />
              <h2 className="text-lg font-bold text-primary font-headline">Zonas Logística</h2>
            </div>
            <Button 
              onClick={handleSaveAll}
              size="sm"
              className="h-8 bg-indigo-700 hover:bg-indigo-800 text-[10px] font-bold gap-2 rounded-lg"
            >
              <Save className="w-3.5 h-3.5" />
              Guardar Todo
            </Button>
          </div>

          {/* Consolidated KPI Card */}
          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
            <CardHeader className="bg-slate-50 border-b py-4">
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-indigo-600" />
                <CardTitle className="text-sm font-black text-indigo-700 uppercase tracking-tight">Semáforo Zonas Logísticas</CardTitle>
              </div>
              <CardDescription className="text-[10px]">Configura los umbrales de semaforización por ubicación.</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b">
                      <th className="p-3 text-[9px] font-black uppercase text-indigo-900">Nave</th>
                      <th className="p-3 text-[9px] font-black uppercase text-green-600">Verde</th>
                      <th className="p-3 text-[9px] font-black uppercase text-yellow-600">Amarillo</th>
                      <th className="p-3 text-[9px] font-black uppercase text-red-600">Rojo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {localData.map((item, idx) => (
                      <tr key={item.nave} className="hover:bg-slate-50/50 transition-colors">
                        <td className="p-3 text-[11px] font-black text-indigo-700">{item.nave}</td>
                        <td className="p-2">
                          <Input 
                            value={item.verde} 
                            onChange={(e) => handleInputChange(idx, 'verde', e.target.value)}
                            className="h-8 text-[10px] p-2 border-green-100 bg-green-50/30 font-bold focus-visible:ring-green-500"
                          />
                        </td>
                        <td className="p-2">
                          <Input 
                            value={item.amarillo} 
                            onChange={(e) => handleInputChange(idx, 'amarillo', e.target.value)}
                            className="h-8 text-[10px] p-2 border-yellow-100 bg-yellow-50/30 font-bold focus-visible:ring-yellow-500"
                          />
                        </td>
                        <td className="p-2">
                          <Input 
                            value={item.rojo} 
                            onChange={(e) => handleInputChange(idx, 'rojo', e.target.value)}
                            className="h-8 text-[10px] p-2 border-red-100 bg-red-50/30 font-bold focus-visible:ring-red-500"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3 items-start">
            <Info className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-snug">
              Esta matriz centraliza los objetivos de productividad. Los valores se utilizan para automatizar los reportes de turno y son persistentes únicamente en este dispositivo.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
