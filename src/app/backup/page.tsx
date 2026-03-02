"use client"

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Archive, Download, Loader2, ServerCrash } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Import all stores
import { usePuntosStore } from '@/lib/puntos-store';
import { useOperativoStore } from '@/lib/operativo-store';
import { useHeadcountStore } from '@/lib/hc-store';
import { useEquiposStore } from '@/lib/equipos-store';
import { useTramosStore } from '@/lib/tramos-store';
import { usePlantillasStore } from '@/lib/plantillas-store';
import { useKpiStore } from '@/lib/kpi-store';

// Import the new ZIP utility
import { exportAllToZip } from '@/lib/export-utils';

export default function BackupPage() {
  const [isBackingUp, setIsBackingUp] = useState(false);
  const { toast } = useToast();

  // Load all data from stores
  const { puntos, isLoaded: puntosLoaded } = usePuntosStore();
  const { registros: registrosOperativos, isLoaded: operativoLoaded } = useOperativoStore();
  const { records: headcountRecords, isLoaded: hcLoaded } = useHeadcountStore();
  const { records: equiposRecords, isLoaded: equiposLoaded } = useEquiposStore();
  const { records: tramosRecords, isLoaded: tramosLoaded } = useTramosStore();
  const { plantillas: plantillasEspeciales, isLoaded: plantillasLoaded } = usePlantillasStore();
  const { kpis: kpiRecords, isLoaded: kpisLoaded } = useKpiStore();
  
  const allDataLoaded = puntosLoaded && operativoLoaded && hcLoaded && equiposLoaded && tramosLoaded && plantillasLoaded && kpisLoaded;

  const handleBackup = async () => {
    setIsBackingUp(true);
    toast({
      title: 'Generando Backup...',
      description: 'Esto puede tardar unos segundos. Por favor, espera.',
    });

    try {
      await exportAllToZip(
        puntos,
        registrosOperativos,
        headcountRecords,
        equiposRecords,
        tramosRecords,
        plantillasEspeciales,
        kpiRecords
      );
      toast({
        title: '¡Backup Completo!',
        description: 'El archivo .zip se ha descargado correctamente.',
      });
    } catch (error) {
      console.error("Backup failed", error);
      toast({
        variant: 'destructive',
        title: 'Error en el Backup',
        description: 'No se pudo generar el archivo .zip.',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  return (
    <div className="p-4 pb-24 space-y-6 md:max-w-md md:mx-auto animate-in fade-in duration-500">
      <header>
        <h1 className="text-2xl font-bold text-primary font-headline">Respaldo de Datos</h1>
        <p className="text-muted-foreground text-sm">
          Genera un archivo .zip con todos los datos de la aplicación.
        </p>
      </header>

      <Card className="shadow-md border-none ring-1 ring-border">
        <CardHeader className="text-center">
          <div className="mx-auto bg-primary text-primary-foreground rounded-full p-4 w-fit mb-4">
            <Archive className="h-8 w-8" />
          </div>
          <CardTitle>Backup Centralizado</CardTitle>
          <CardDescription>Exporta toda tu información en un solo archivo .zip.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 text-blue-800 text-xs">
            <p>Con un solo clic, se generará un archivo comprimido que contiene 7 reportes en formato CSV (compatibles con Excel):</p>
            <ul className="list-disc pl-5 mt-2 font-medium">
              <li>Bitácora de Puntos</li>
              <li>Reporte de Ausentismo</li>
              <li>Bitácora de Headcount (HC)</li>
              <li>Inventario de Equipos</li>
              <li>Inventario de Tramos</li>
              <li>Plantillas Especiales</li>
              <li>Configuración de KPIs</li>
            </ul>
          </div>

          <Button 
            onClick={handleBackup} 
            disabled={isBackingUp || !allDataLoaded}
            className="w-full h-12 text-base font-bold gap-3"
          >
            {isBackingUp ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Download className="h-5 w-5" />
            )}
            {isBackingUp ? 'Generando...' : 'Generar y Descargar Backup'}
          </Button>

          {!allDataLoaded && (
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando datos de los módulos...
            </div>
          )}

        </CardContent>
      </Card>
      
      <Card className="bg-amber-50 border-amber-200">
        <CardContent className="pt-6 flex items-start gap-4">
          <ServerCrash className="h-6 w-6 text-amber-600 shrink-0 mt-1" />
          <div>
            <CardTitle className="text-base text-amber-800 mb-1">¿Por qué respaldar?</CardTitle>
            <CardDescription className="text-amber-900/80 text-xs">
              Dado que esta aplicación guarda los datos solo en tu dispositivo, es crucial que realices respaldos periódicos. Si borras los datos de tu navegador o cambias de dispositivo, perderás la información.
            </CardDescription>
          </div>
        </CardContent>
      </Card>

    </div>
  );
}
