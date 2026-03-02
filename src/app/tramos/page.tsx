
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
  Trash2, 
  Info, 
  MapPin, 
  Factory,
  Map,
  Layers,
  CheckCircle2,
  Filter,
  ChevronDown,
  FileSpreadsheet
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { TramoArea, TramoTipo } from '@/lib/types';
import { exportTramosToCSV } from '@/lib/export-utils';

const NAVES = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
const TIPOS: TramoTipo[] = ['Ramal', 'Mercado', 'Estación'];

const PLURAL_TIPOS: Record<TramoTipo, string> = {
  'Ramal': 'Ramales',
  'Mercado': 'Mercados',
  'Estación': 'Estaciones'
};

export default function TramosPage() {
  const { records, saveTramos, isLoaded } = useTramosStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [selectedNave, setSelectedNave] = useState(NAVES[0]);
  const [localAreas, setLocalAreas] = useState<TramoArea[]>([]);
  const [typeFilters, setTypeFilters] = useState<TramoTipo[]>(TIPOS);

  const isReadOnly = selectedNave === 'Todos';

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      if (selectedNave === 'Todos') {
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

  const filteredAreas = useMemo(() => {
    return localAreas.filter(a => typeFilters.includes(a.tipo));
  }, [localAreas, typeFilters]);

  const summaryStats = useMemo(() => {
    const stats = {
      ramales: 0,
      mercados: 0,
      estaciones: 0,
      total: filteredAreas.length,
      comisionado: { pou: 0, np: 0 },
      glt: { pou: 0, np: 0 }
    };

    filteredAreas.forEach(a => {
      if (a.tipo === 'Ramal') stats.ramales++;
      if (a.tipo === 'Mercado') stats.mercados++;
      if (a.tipo === 'Estación') stats.estaciones++;

      stats.comisionado.pou += (Number(a.comisionado.pou) || 0);
      stats.comisionado.np += (Number(a.comisionado.np) || 0);
      stats.glt.pou += (Number(a.glt.pou) || 0);
      stats.glt.np += (Number(a.glt.np) || 0);
    });

    return stats;
  }, [filteredAreas]);

  const handleAddArea = (tipo: TramoTipo) => {
    const newArea: TramoArea = {
      id: crypto.randomUUID(),
      nombre: '',
      tipo,
      comisionado: { estanterias: '', niveles: '', pou: '', np: '' },
      glt: { huellaPou: '', huellaEspera: '', pou: '', np: '' }
    };
    setLocalAreas([...localAreas, newArea]);
    if (!typeFilters.includes(tipo)) {
      setTypeFilters(prev => [...prev, tipo]);
    }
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

  const toggleTypeFilter = (tipo: TramoTipo) => {
    setTypeFilters(prev => 
      prev.includes(tipo) ? prev.filter(t => t !== tipo) : [...prev, tipo]
    );
  };

  const selectAllFilters = () => {
    setTypeFilters(TIPOS);
  };

  const handleSave = () => {
    if (isReadOnly) return;
    saveTramos(selectedNave, localAreas);
    toast({
      title: "Tramos Actualizados",
      description: `Se han guardado los cambios para ${selectedNave}.`,
    });
  };

  const handleExportExcel = () => {
    const toExport = isReadOnly ? records : records.filter(r => r.nave === selectedNave);
    exportTramosToCSV(toExport);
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
        
        <div className="flex justify-between items-center relative z-10 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
              <Route className="text-white w-6 h-6" />
            </div>
            <div>
              <p className="text-white/70 text-xs font-medium">Estructura Operativa</p>
              <h1 className="text-white text-xl font-bold font-headline">Tramos y Áreas</h1>
            </div>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleExportExcel}
            className="h-8 w-8 p-0 bg-white/10 text-white hover:bg-white/20 border border-white/20 rounded-full"
            disabled={localAreas.length === 0}
          >
            <FileSpreadsheet className="h-4 w-4" />
          </Button>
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
        <Card className="bg-slate-900 text-white border-none shadow-xl rounded-2xl overflow-hidden">
          <CardHeader className="bg-white/5 py-3 border-b border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <CardTitle className="text-[10px] font-black uppercase tracking-widest text-white/80">Resumen Operativo</CardTitle>
              </div>

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-7 text-[8px] font-black uppercase bg-white/10 text-white border border-white/20 hover:bg-white/20 rounded-lg gap-1.5">
                    <Filter className="w-3 h-3" />
                    Filtrar {typeFilters.length < TIPOS.length && `(${typeFilters.length})`}
                    <ChevronDown className="w-3 h-3 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[180px] p-2" align="end">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between border-b pb-1.5 mb-1.5">
                      <span className="text-[9px] font-black uppercase text-slate-500">Filtrar por Tipo</span>
                      <Button variant="ghost" size="sm" className="h-5 text-[8px] font-bold px-1.5" onClick={selectAllFilters}>Todas</Button>
                    </div>
                    {TIPOS.map(tipo => (
                      <div key={tipo} className="flex items-center space-x-2 p-1 hover:bg-slate-50 rounded-md transition-colors">
                        <Checkbox 
                          id={`filter-${tipo}`} 
                          checked={typeFilters.includes(tipo)}
                          onCheckedChange={() => toggleTypeFilter(tipo)}
                        />
                        <label htmlFor={`filter-${tipo}`} className="text-[10px] font-black uppercase leading-none cursor-pointer flex-1">
                          {PLURAL_TIPOS[tipo]}
                        </label>
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </CardHeader>
          <CardContent className="p-4 space-y-4">
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: 'Ramales', val: summaryStats.ramales, icon: Factory, color: 'text-blue-400' },
                { label: 'Mercados', val: summaryStats.mercados, icon: Map, color: 'text-orange-400' },
                { label: 'Estaciones', val: summaryStats.estaciones, icon: MapPin, color: 'text-red-400' },
                { label: 'Total Áreas', val: summaryStats.total, icon: Layers, color: 'text-indigo-400' }
              ].map(item => (
                <div key={item.label} className="flex flex-col items-center bg-white/5 p-2 rounded-xl border border-white/10 text-center">
                  <item.icon className={cn("w-3.5 h-3.5 mb-1", item.color)} />
                  <span className="text-sm font-black">{item.val}</span>
                  <span className="text-[7px] font-black uppercase opacity-60 truncate w-full px-1">{item.label}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/10">
               <div className="space-y-3">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-indigo-400" />
                    <span className="text-[9px] font-black uppercase text-white/50">Comisionado</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <div className="flex flex-col">
                       <span className="text-xs font-black">{summaryStats.comisionado.pou}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">Pou Total</span>
                    </div>
                    <div className="flex flex-col text-right">
                       <span className="text-xs font-black">{summaryStats.comisionado.np}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">NP Total</span>
                    </div>
                  </div>
               </div>
               <div className="space-y-3 border-l border-white/10 pl-4">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-orange-400" />
                    <span className="text-[9px] font-black uppercase text-white/50">GLT</span>
                  </div>
                  <div className="flex justify-between items-end">
                    <div className="flex flex-col">
                       <span className="text-xs font-black">{summaryStats.glt.pou}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">Pou Total</span>
                    </div>
                    <div className="flex flex-col text-right">
                       <span className="text-xs font-black">{summaryStats.glt.np}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">NP Total</span>
                    </div>
                  </div>
               </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-slate-700" />
            <h2 className="text-lg font-bold text-primary font-headline">Áreas a Cargo</h2>
          </div>
          {!isReadOnly && (
            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={() => handleAddArea('Ramal')} size="sm" variant="outline" className="h-7 text-[8px] font-black uppercase border-blue-200 text-blue-700 bg-blue-50/50">
                + Ramal
              </Button>
              <Button onClick={() => handleAddArea('Mercado')} size="sm" variant="outline" className="h-7 text-[8px] font-black uppercase border-orange-200 text-orange-700 bg-orange-50/50">
                + Mercado
              </Button>
              <Button onClick={() => handleAddArea('Estación')} size="sm" variant="outline" className="h-7 text-[8px] font-black uppercase border-red-200 text-red-700 bg-red-50/50">
                + Estación
              </Button>
              <div className="w-px h-6 bg-slate-200 mx-1" />
              <Button onClick={handleSave} size="sm" className="h-7 bg-slate-800 hover:bg-slate-900 text-[9px] font-black uppercase">
                <Save className="w-3.5 h-3.5 mr-1" /> Guardar
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-3">
          {filteredAreas.length === 0 ? (
            <Card className="border-dashed py-12 flex flex-col items-center justify-center text-muted-foreground bg-white">
              <Route className="w-10 h-10 opacity-10 mb-2" />
              <p className="text-xs font-bold uppercase tracking-widest text-center px-6">
                {typeFilters.length < TIPOS.length ? "No hay áreas del tipo seleccionado" : "Sin tramos registrados"}
              </p>
            </Card>
          ) : (
            filteredAreas.map((area) => (
              <Card key={area.id} className="shadow-sm border-none ring-1 ring-border overflow-hidden bg-white animate-in fade-in slide-in-from-bottom-2 duration-300">
                <CardHeader className="bg-slate-50 border-b py-2 px-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 flex-1">
                      <div className={cn(
                        "w-2.5 h-2.5 rounded-full shrink-0",
                        area.tipo === 'Ramal' ? "bg-blue-500" :
                        area.tipo === 'Mercado' ? "bg-orange-500" :
                        "bg-red-500"
                      )} />
                      <Input 
                        placeholder="NOMBRE ÁREA" 
                        value={area.nombre}
                        onChange={(e) => handleUpdateArea(area.id, 'nombre', e.target.value.toUpperCase())}
                        readOnly={isReadOnly}
                        className="h-8 text-[11px] font-black uppercase border-none bg-transparent focus-visible:ring-0 p-0"
                      />
                      <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter shrink-0">{area.tipo}</span>
                    </div>
                    {!isReadOnly && (
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-slate-300 hover:text-red-500" onClick={() => handleRemoveArea(area.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="divide-y divide-slate-50">
                    <div className="p-3 bg-white">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-[9px] font-black text-blue-700 uppercase">Comisionado</span>
                        <div className="h-px bg-blue-50 flex-1" />
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-slate-400 uppercase leading-none">Estanterías</Label>
                          <Input 
                            placeholder="Detalle" 
                            value={area.comisionado.estanterias}
                            onChange={(e) => handleUpdateArea(area.id, 'comisionado.estanterias', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[9px] border-none bg-slate-50/50 p-1.5 focus-visible:ring-1 focus-visible:ring-blue-200"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-slate-400 uppercase leading-none">Niveles</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.comisionado.niveles}
                            onChange={(e) => handleUpdateArea(area.id, 'comisionado.niveles', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[9px] font-bold text-center border-none bg-slate-50/50 p-0 focus-visible:ring-1 focus-visible:ring-blue-200"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-blue-600 uppercase leading-none text-center block">Pou</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.comisionado.pou}
                            onChange={(e) => handleUpdateArea(area.id, 'comisionado.pou', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[10px] font-black text-blue-700 text-center border-none bg-blue-50/50 p-0 focus-visible:ring-1 focus-visible:ring-blue-300"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-blue-600 uppercase leading-none text-center block">NP</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.comisionado.np}
                            onChange={(e) => handleUpdateArea(area.id, 'comisionado.np', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[10px] font-black text-blue-700 text-center border-none bg-blue-50/50 p-0 focus-visible:ring-1 focus-visible:ring-blue-300"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-50/30">
                      <div className="flex items-center gap-1.5 mb-2">
                        <span className="text-[9px] font-black text-orange-700 uppercase">GLT (Huellas)</span>
                        <div className="h-px bg-orange-50 flex-1" />
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-slate-400 uppercase leading-none">H. Pou</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.glt.huellaPou}
                            onChange={(e) => handleUpdateArea(area.id, 'glt.huellaPou', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[9px] font-bold text-center border-none bg-white p-0 focus-visible:ring-1 focus-visible:ring-orange-200"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-slate-400 uppercase leading-none">H. Espera</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.glt.huellaEspera}
                            onChange={(e) => handleUpdateArea(area.id, 'glt.huellaEspera', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[9px] font-bold text-center border-none bg-white p-0 focus-visible:ring-1 focus-visible:ring-orange-200"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-orange-600 uppercase leading-none text-center block">Pou</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.glt.pou}
                            onChange={(e) => handleUpdateArea(area.id, 'glt.pou', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[10px] font-black text-orange-700 text-center border-none bg-orange-50/50 p-0 focus-visible:ring-1 focus-visible:ring-orange-300"
                          />
                        </div>
                        <div className="space-y-0.5">
                          <Label className="text-[7px] font-black text-orange-600 uppercase leading-none text-center block">NP</Label>
                          <Input 
                            type="number"
                            placeholder="0"
                            value={area.glt.np}
                            onChange={(e) => handleUpdateArea(area.id, 'glt.np', e.target.value)}
                            readOnly={isReadOnly}
                            className="h-7 text-[10px] font-black text-orange-700 text-center border-none bg-orange-50/50 p-0 focus-visible:ring-1 focus-visible:ring-orange-300"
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

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex gap-3 items-start shadow-sm">
          <Info className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
          <p className="text-[10px] text-muted-foreground leading-snug">
            {isReadOnly 
              ? "Resumen consolidado de todos los tramos operativos registrados."
              : "La vista en lista técnica facilita la lectura de Pou y NP para cada área de la nave. Utiliza el filtro en el resumen para visualizar tipos específicos."}
          </p>
        </div>
      </div>
    </div>
  );
}
