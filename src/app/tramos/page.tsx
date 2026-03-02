
"use client"

import { useState, useEffect, useMemo } from 'react';
import { useTramosStore } from '@/lib/tramos-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { 
  Route, 
  Loader2, 
  Save, 
  Plus, 
  Trash2, 
  Info, 
  Box, 
  MapPin, 
  Settings2,
  BarChart3
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { TramoArea } from '@/lib/types';

const NAVES = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];

export default function TramosPage() {
  const { records, saveTramos, isLoaded } = useTramosStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [selectedNave, setSelectedNave] = useState(NAVES[0]);
  const [localAreas, setLocalAreas] = useState<TramoArea[]>([]);

  const isReadOnly = selectedNave === 'Todos';

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      if (selectedNave === 'Todos') {
        // Aggregation for all naves
        const allAreas: TramoArea[] = [];
        const navesWithData = records.filter(r => r.nave !== 'Todos');
        
        navesWithData.forEach(record => {
           record.areas.forEach(area => {
              allAreas.push({
                ...area,
                nombre: `${record.nave.replace('Nave ', 'N')} - ${area.nombre}`
              });
           });
        });

        setLocalAreas(allAreas);
        return;
      }

      const record = records.find(r => r.nave === selectedNave);
      if (record) {
        setLocalAreas(record.areas);
      } else {
        setLocalAreas([]);
      }
    }
  }, [records, isLoaded, selectedNave]);

  const totals = useMemo(() => {
    const sum = {
      puntosUso: 0,
      numPartes: 0
    };

    localAreas.forEach(a => {
      sum.puntosUso += (Number(a.comisionado.puntosUso) || 0) + (Number(a.glt.puntosUso) || 0);
      sum.numPartes += (Number(a.comisionado.numPartes) || 0) + (Number(a.glt.numPartes) || 0);
    });

    return sum;
  }, [localAreas]);

  const handleAddArea = () => {
    const newArea: TramoArea = {
      id: crypto.randomUUID(),
      nombre: '',
      comisionado: { info: '', puntosUso: '', numPartes: '' },
      glt: { info: '', puntosUso: '', numPartes: '' }
    };
    setLocalAreas([...localAreas, newArea]);
  };

  const handleUpdateArea = (id: string, fieldPath: string, value: any) => {
    setLocalAreas(prev => prev.map(area => {
      if (area.id !== id) return area;

      const newArea = { ...area };
      const parts = fieldPath.split('.');
      
      if (parts.length === 1) {
        (newArea as any)[parts[0]] = value;
      } else if (parts.length === 2) {
        (newArea as any)[parts[0]] = { ...(newArea as any)[parts[0]], [parts[1]]: value };
      }
      
      return newArea;
    }));
  };

  const handleRemoveArea = (id: string) => {
    setLocalAreas(prev => prev.filter(a => a.id !== id));
  };

  const handleSave = () => {
    if (isReadOnly) return;
    saveTramos(selectedNave, localAreas);
    toast({
      title: "Tramos Actualizados",
      description: `Se han guardado los cambios para ${selectedNave}.`,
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
      <div className="bg-slate-700 pt-12 pb-20 px-6 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        
        <div className="flex items-center gap-3 relative z-10 mb-6">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
            <Route className="text-white w-6 h-6" />
          </div>
          <div>
            <p className="text-white/70 text-xs font-medium">Estructura Operativa</p>
            <h1 className="text-white text-xl font-bold font-headline">Tramos y Áreas</h1>
          </div>
        </div>

        <Select value={selectedNave} onValueChange={setSelectedNave}>
          <SelectTrigger className="bg-white/10 border-white/20 text-white font-bold h-11 rounded-xl relative z-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {NAVES.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="px-6 -mt-8 relative z-20 space-y-6">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-bold text-primary font-headline">Áreas a Cargo</h2>
          </div>
          {!isReadOnly && (
            <div className="flex gap-2">
              <Button onClick={handleAddArea} size="sm" variant="outline" className="h-8 text-[10px] font-bold border-slate-300">
                <Plus className="w-3.5 h-3.5 mr-1" /> Añadir
              </Button>
              <Button onClick={handleSave} size="sm" className="h-8 bg-slate-800 hover:bg-slate-900 text-[10px] font-bold">
                <Save className="w-3.5 h-3.5 mr-1" /> Guardar
              </Button>
            </div>
          )}
          {isReadOnly && (
             <div className="text-[10px] font-black text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-100 flex items-center gap-1.5">
               <BarChart3 className="w-3 h-3" /> Resumen Global
             </div>
          )}
        </div>

        <div className="space-y-4">
          {localAreas.length === 0 ? (
            <Card className="border-dashed py-12 flex flex-col items-center justify-center text-muted-foreground bg-white">
              <Route className="w-10 h-10 opacity-10 mb-2" />
              <p className="text-xs font-bold uppercase tracking-widest">Sin tramos registrados</p>
              {!isReadOnly && <Button variant="link" size="sm" onClick={handleAddArea} className="text-[10px] font-bold">Crear el primero</Button>}
            </Card>
          ) : (
            localAreas.map((area) => (
              <Card key={area.id} className="shadow-sm border-none ring-1 ring-border overflow-hidden bg-white">
                <CardHeader className="bg-slate-50 border-b py-3 px-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 flex-1">
                      <Settings2 className="w-4 h-4 text-slate-500" />
                      {isReadOnly ? (
                        <span className="text-xs font-black text-slate-700 uppercase">{area.nombre}</span>
                      ) : (
                        <Input 
                          placeholder="Nombre del Área / Ramal" 
                          value={area.nombre}
                          onChange={(e) => handleUpdateArea(area.id, 'nombre', e.target.value)}
                          className="h-8 text-[11px] font-black uppercase border-none bg-transparent focus-visible:ring-0 p-0"
                        />
                      )}
                    </div>
                    {!isReadOnly && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-red-300 hover:text-red-500" onClick={() => handleRemoveArea(area.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-4 space-y-4">
                  {/* Comisionado Section */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-1.5 h-3 bg-blue-500 rounded-full" />
                      <span className="text-[9px] font-black text-blue-700 uppercase">Comisionado</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      <Input 
                        placeholder="Detalles (Ej: 20 Estanterías)" 
                        value={area.comisionado.info}
                        onChange={(e) => handleUpdateArea(area.id, 'comisionado.info', e.target.value)}
                        readOnly={isReadOnly}
                        className="h-8 text-[10px] border-slate-100"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-[8px] font-black text-slate-400 uppercase">Pts. Uso</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.comisionado.puntosUso}
                            onChange={(e) => handleUpdateArea(area.id, 'comisionado.puntosUso', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-8 text-xs font-bold"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[8px] font-black text-slate-400 uppercase">Núm. Parte</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.comisionado.numPartes}
                            onChange={(e) => handleUpdateArea(area.id, 'comisionado.numPartes', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-8 text-xs font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-slate-100 w-full" />

                  {/* GLT Section */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-1.5 h-3 bg-orange-500 rounded-full" />
                      <span className="text-[9px] font-black text-orange-700 uppercase">GLT</span>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      <Input 
                        placeholder="Detalles (Ej: 51 huellas)" 
                        value={area.glt.info}
                        onChange={(e) => handleUpdateArea(area.id, 'glt.info', e.target.value)}
                        readOnly={isReadOnly}
                        className="h-8 text-[10px] border-slate-100"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <Label className="text-[8px] font-black text-slate-400 uppercase">Pts. Uso</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.glt.puntosUso}
                            onChange={(e) => handleUpdateArea(area.id, 'glt.puntosUso', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-8 text-xs font-bold"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[8px] font-black text-slate-400 uppercase">Núm. Parte</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.glt.numPartes}
                            onChange={(e) => handleUpdateArea(area.id, 'glt.numPartes', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-8 text-xs font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {localAreas.length > 0 && (
          <Card className="bg-slate-900 text-white border-none shadow-xl rounded-2xl overflow-hidden">
            <CardContent className="p-4 flex justify-between items-center">
               <div className="space-y-1">
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Puntos de Uso</p>
                 <p className="text-xl font-black">{totals.puntosUso}</p>
               </div>
               <div className="w-px h-8 bg-white/10" />
               <div className="space-y-1 text-right">
                 <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Total Núm. de Parte</p>
                 <p className="text-xl font-black">{totals.numPartes}</p>
               </div>
            </CardContent>
          </Card>
        )}

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex gap-3 items-start shadow-sm">
          <Info className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
          <p className="text-[10px] text-muted-foreground leading-snug">
            {isReadOnly 
              ? "Resumen consolidado de todos los tramos operativos registrados por nave."
              : "Registra los ramales y mercados de esta nave. La información se guarda localmente."}
          </p>
        </div>
      </div>
    </div>
  );
}
