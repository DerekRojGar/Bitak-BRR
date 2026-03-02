"use client"

import { useState, useEffect } from 'react';
import { usePlantillasStore } from '@/lib/plantillas-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Construction, Loader2, Save, Info, PenTool, Hammer, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { exportPlantillasToCSV } from '@/lib/export-utils';

export default function EspecialesDashboardPage() {
  const { plantillas, savePlantilla, isLoaded } = usePlantillasStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);

  const [montajesContent, setMontajesContent] = useState('');
  const [hojalateriasContent, setHojalateriasContent] = useState('');

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      const montajes = plantillas.find(p => p.type === 'montajes');
      const hojalaterias = plantillas.find(p => p.type === 'hojalaterias');
      
      if (montajes) setMontajesContent(montajes.content);
      if (hojalaterias) setHojalateriasContent(hojalaterias.content);
    }
  }, [plantillas, isLoaded]);

  const handleSave = (type: 'montajes' | 'hojalaterias') => {
    const content = type === 'montajes' ? montajesContent : hojalateriasContent;
    savePlantilla(type, content);
    
    toast({
      title: "Información Guardada",
      description: `La plantilla de ${type} ha sido actualizada localmente.`,
    });
  };

  const handleExportExcel = () => {
    exportPlantillasToCSV(plantillas);
  };

  if (!isMounted || !isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const lastUpdateMontajes = plantillas.find(p => p.type === 'montajes')?.updatedAt;
  const lastUpdateHojalaterias = plantillas.find(p => p.type === 'hojalaterias')?.updatedAt;

  const formatDate = (dateStr?: string) => {
    if (!dateStr || !isValid(parseISO(dateStr))) return 'Sin registros';
    return format(parseISO(dateStr), 'dd MMM yyyy HH:mm', { locale: es });
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:max-w-md md:mx-auto">
      {/* Top Banner */}
      <div className="bg-slate-800 pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex justify-between items-center relative z-10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Construction className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium">Panel Operativo</p>
              <h1 className="text-white text-xl font-bold font-headline">Plantillas Especiales</h1>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleExportExcel}
            className="h-8 w-8 p-0 bg-white/10 text-white hover:bg-white/20 border border-white/20 rounded-full"
            disabled={plantillas.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="px-6 -mt-8 relative z-20 space-y-6">
        {/* Montajes Card */}
        <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
          <CardHeader className="bg-blue-50/50 border-b py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <PenTool className="w-5 h-5 text-blue-600" />
                <CardTitle className="text-sm font-black text-blue-700 uppercase tracking-tight">Personal Montajes</CardTitle>
              </div>
              <Button 
                onClick={() => handleSave('montajes')}
                size="sm"
                className="h-7 bg-blue-700 hover:bg-blue-800 text-[10px] font-bold gap-1.5 rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                Guardar
              </Button>
            </div>
            <CardDescription className="text-[10px]">Plantilla autorizada para el área de montajes.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="montajes" className="text-[9px] uppercase font-bold text-muted-foreground">Descripción de Plantilla</Label>
              <Textarea 
                id="montajes"
                placeholder="Escribe aquí los detalles del personal para montajes..."
                value={montajesContent}
                onChange={(e) => setMontajesContent(e.target.value)}
                className="min-h-[150px] text-xs resize-none border-blue-100 focus-visible:ring-blue-500"
              />
            </div>
            <div className="flex items-center gap-1.5 text-[8px] font-bold text-slate-400">
              Ultima actualización: {formatDate(lastUpdateMontajes)}
            </div>
          </CardContent>
        </Card>

        {/* Hojalaterias Card */}
        <Card className="shadow-md border-none ring-1 ring-border overflow-hidden bg-white">
          <CardHeader className="bg-orange-50/50 border-b py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Hammer className="w-5 h-5 text-orange-600" />
                <CardTitle className="text-sm font-black text-orange-700 uppercase tracking-tight">Personal Hojalaterías</CardTitle>
              </div>
              <Button 
                onClick={() => handleSave('hojalaterias')}
                size="sm"
                className="h-7 bg-orange-700 hover:bg-orange-800 text-[10px] font-bold gap-1.5 rounded-lg"
              >
                <Save className="w-3.5 h-3.5" />
                Guardar
              </Button>
            </div>
            <CardDescription className="text-[10px]">Plantilla autorizada para el área de hojalaterías.</CardDescription>
          </CardHeader>
          <CardContent className="p-4 space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="hojalaterias" className="text-[9px] uppercase font-bold text-muted-foreground">Descripción de Plantilla</Label>
              <Textarea 
                id="hojalaterias"
                placeholder="Escribe aquí los detalles del personal para hojalaterías..."
                value={hojalateriasContent}
                onChange={(e) => setHojalateriasContent(e.target.value)}
                className="min-h-[150px] text-xs resize-none border-orange-100 focus-visible:ring-orange-500"
              />
            </div>
            <div className="flex items-center gap-1.5 text-[8px] font-bold text-slate-400">
              Ultima actualización: {formatDate(lastUpdateHojalaterias)}
            </div>
          </CardContent>
        </Card>

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex gap-3 items-start shadow-sm">
          <Info className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
          <p className="text-[10px] text-muted-foreground leading-snug">
            Esta información se captura manualmente y sirve como referencia estática para la estructura de personal en áreas especiales. Los cambios se guardan localmente en este dispositivo.
          </p>
        </div>
      </div>
    </div>
  );
}
