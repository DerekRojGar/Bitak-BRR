
"use client"

import { useState, useEffect } from 'react';
import { useKpiStore } from '@/lib/kpi-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { BarChart3, Loader2, Save, Info, AlertTriangle, CheckCircle2, Target } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const DEFAULT_NAVE_04 = {
  nave: 'Nave 04',
  verde: '300 a 250',
  amarillo: '245 a 220',
  rojo: '230 a 200'
};

export default function KpiDashboardPage() {
  const { kpis, updateKpi, isLoaded } = useKpiStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  
  // Local state for editing Nave 04
  const [nave04Data, setNave04Data] = useState(DEFAULT_NAVE_04);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded && kpis.length > 0) {
      const nave04 = kpis.find(k => k.nave === 'Nave 04');
      if (nave04) {
        setNave04Data({
          nave: 'Nave 04',
          verde: nave04.verde,
          amarillo: nave04.amarillo,
          rojo: nave04.rojo
        });
      }
    }
  }, [kpis, isLoaded]);

  const handleSave = (nave: string, data: typeof DEFAULT_NAVE_04) => {
    updateKpi(nave, {
      verde: data.verde,
      amarillo: data.amarillo,
      rojo: data.rojo
    });
    toast({
      title: "KPI Actualizado",
      description: `Los rangos para ${nave} se han guardado localmente.`,
    });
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
        
        <div className="flex items-center gap-3 relative z-10 mb-6">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
            <BarChart3 className="text-white w-6 h-6" />
          </div>
          <div>
            <p className="text-white/70 text-xs font-medium">Panel de Control</p>
            <h1 className="text-white text-xl font-bold font-headline">Indicadores KPI</h1>
          </div>
        </div>
      </div>

      <div className="px-6 -mt-8 relative z-20 space-y-6">
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Target className="w-5 h-5 text-indigo-700" />
            <h2 className="text-lg font-bold text-primary font-headline">Zonas Logística</h2>
          </div>

          {/* Nave 04 KPI Card */}
          <Card className="shadow-md border-none ring-1 ring-border overflow-hidden">
            <CardHeader className="bg-slate-50 border-b pb-4">
              <div className="flex justify-between items-center">
                <CardTitle className="text-sm font-black text-indigo-700 uppercase tracking-tight">Nave 04</CardTitle>
                <div className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-[10px] font-bold">CONFIGURABLE</div>
              </div>
              <CardDescription className="text-[10px]">Define los rangos de semaforización para el desempeño.</CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-5">
              
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full bg-green-500 shadow-sm shadow-green-200" />
                    <Label className="text-[10px] font-black uppercase text-green-700">Rango Verde (Excelente)</Label>
                  </div>
                  <Input 
                    value={nave04Data.verde} 
                    onChange={(e) => setNave04Data({...nave04Data, verde: e.target.value})}
                    placeholder="Ej: 300 a 250"
                    className="h-9 text-xs border-green-100 bg-green-50/30 focus-visible:ring-green-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full bg-yellow-400 shadow-sm shadow-yellow-100" />
                    <Label className="text-[10px] font-black uppercase text-yellow-700">Rango Amarillo (Regular)</Label>
                  </div>
                  <Input 
                    value={nave04Data.amarillo} 
                    onChange={(e) => setNave04Data({...nave04Data, amarillo: e.target.value})}
                    placeholder="Ej: 245 a 220"
                    className="h-9 text-xs border-yellow-100 bg-yellow-50/30 focus-visible:ring-yellow-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full bg-red-500 shadow-sm shadow-red-200" />
                    <Label className="text-[10px] font-black uppercase text-red-700">Rango Rojo (Crítico)</Label>
                  </div>
                  <Input 
                    value={nave04Data.rojo} 
                    onChange={(e) => setNave04Data({...nave04Data, rojo: e.target.value})}
                    placeholder="Ej: 230 a 200"
                    className="h-9 text-xs border-red-100 bg-red-50/30 focus-visible:ring-red-500"
                  />
                </div>
              </div>

              <Button 
                onClick={() => handleSave('Nave 04', nave04Data)}
                className="w-full h-10 bg-indigo-700 hover:bg-indigo-800 text-xs font-bold gap-2 rounded-xl"
              >
                <Save className="w-4 h-4" />
                Actualizar Nave 04
              </Button>
            </CardContent>
          </Card>

          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3 items-start">
            <Info className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
            <p className="text-[11px] text-muted-foreground leading-snug">
              Los valores ingresados aquí se utilizan para la semaforización automática en los reportes de productividad. Estos datos son persistentes en tu dispositivo local.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
