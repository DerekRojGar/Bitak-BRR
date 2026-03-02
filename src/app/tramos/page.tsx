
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
  MapPin, 
  Settings2,
  BarChart3,
  Filter,
  ChevronDown,
  LayoutGrid,
  Factory,
  Map,
  Layers,
  CheckCircle2,
  X,
  CheckSquare
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { TramoArea, TramoTipo } from '@/lib/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';

const NAVES = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];
const TIPOS: TramoTipo[] = ['Ramal', 'Mercado', 'Estación'];

export default function TramosPage() {
  const { records, saveTramos, isLoaded } = useTramosStore();
  const { toast } = useToast();
  const [isMounted, setIsMounted] = useState(false);
  const [selectedNave, setSelectedNave] = useState(NAVES[0]);
  const [localAreas, setLocalAreas] = useState<TramoArea[]>([]);
  const [selectedAreaIds, setSelectedAreaIds] = useState<string[]>([]);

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
        setSelectedAreaIds([]);
        return;
      }

      const record = records.find(r => r.nave === selectedNave);
      if (record) {
        setLocalAreas(record.areas);
      } else {
        setLocalAreas([]);
      }
      setSelectedAreaIds([]);
    }
  }, [records, isLoaded, selectedNave]);

  const filteredAreas = useMemo(() => {
    if (selectedAreaIds.length === 0) return localAreas;
    return localAreas.filter(a => selectedAreaIds.includes(a.id));
  }, [localAreas, selectedAreaIds]);

  const summaryStats = useMemo(() => {
    const stats = {
      ramales: 0,
      mercados: 0,
      estaciones: 0,
      total: filteredAreas.length,
      comisionado: { puntos: 0, partes: 0 },
      glt: { puntos: 0, partes: 0 }
    };

    filteredAreas.forEach(a => {
      if (a.tipo === 'Ramal') stats.ramales++;
      if (a.tipo === 'Mercado') stats.mercados++;
      if (a.tipo === 'Estación') stats.estaciones++;

      stats.comisionado.puntos += (Number(a.comisionado.puntosUso) || 0);
      stats.comisionado.partes += (Number(a.comisionado.numPartes) || 0);
      stats.glt.puntos += (Number(a.glt.puntosUso) || 0);
      stats.glt.partes += (Number(a.glt.numPartes) || 0);
    });

    return stats;
  }, [filteredAreas]);

  const handleAddArea = () => {
    const newArea: TramoArea = {
      id: crypto.randomUUID(),
      nombre: '',
      tipo: 'Ramal',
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
    setSelectedAreaIds(prev => prev.filter(selectedId => selectedId !== id));
  };

  const handleSave = () => {
    if (isReadOnly) return;
    saveTramos(selectedNave, localAreas);
    toast({
      title: "Tramos Actualizados",
      description: `Se han guardado los cambios para ${selectedNave}.`,
    });
  };

  const toggleAreaSelection = (id: string) => {
    setSelectedAreaIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    setSelectedAreaIds(localAreas.map(a => a.id));
  };

  const selectByType = (tipo: TramoTipo) => {
    const idsOfType = localAreas.filter(a => a.tipo === tipo).map(a => a.id);
    setSelectedAreaIds(prev => {
      const otherIds = prev.filter(id => !idsOfType.includes(id));
      const allSelected = idsOfType.every(id => prev.includes(id));
      // Si ya están todos los de ese tipo seleccionados, los quitamos. Si no, los añadimos todos.
      return allSelected ? otherIds : Array.from(new Set([...prev, ...idsOfType]));
    });
  };

  const isAllSelected = localAreas.length > 0 && selectedAreaIds.length === localAreas.length;
  const isTypeSelected = (tipo: TramoTipo) => {
    const areasOfType = localAreas.filter(a => a.tipo === tipo);
    return areasOfType.length > 0 && areasOfType.every(a => selectedAreaIds.includes(a.id));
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
        <div className="flex items-center gap-2 bg-white p-2 rounded-xl shadow-sm border border-slate-100">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className={cn(
                "flex-1 h-10 rounded-lg text-[11px] font-bold gap-2 justify-between",
                selectedAreaIds.length > 0 ? "border-slate-800 text-slate-800 bg-slate-50" : "text-muted-foreground"
              )}>
                <div className="flex items-center gap-2">
                  <Filter className="h-3.5 w-3.5" />
                  {selectedAreaIds.length === 0 ? "Filtrar Áreas a Cargo" : `${selectedAreaIds.length} Áreas Seleccionadas`}
                </div>
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[280px] p-0" align="start">
              <div className="p-3 border-b bg-slate-50/50">
                <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Opciones de Filtrado</span>
              </div>
              <div className="p-2 space-y-1">
                {/* Master Toggles */}
                <div 
                  className="flex items-center space-x-2 p-2 hover:bg-slate-50 rounded-md transition-colors cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    isAllSelected ? setSelectedAreaIds([]) : selectAll();
                  }}
                >
                  <Checkbox 
                    id="filter-all" 
                    checked={isAllSelected}
                    onCheckedChange={(checked) => checked ? selectAll() : setSelectedAreaIds([])}
                  />
                  <label htmlFor="filter-all" className="text-[10px] font-black uppercase flex-1 cursor-pointer">TODAS LAS ÁREAS</label>
                </div>
                
                <div className="grid grid-cols-3 gap-1 px-1 py-1">
                  {TIPOS.map(tipo => (
                    <Button 
                      key={tipo}
                      variant={isTypeSelected(tipo) ? "default" : "outline"}
                      size="sm"
                      onClick={() => selectByType(tipo)}
                      className="h-7 text-[8px] font-black uppercase px-1 gap-1"
                    >
                      {isTypeSelected(tipo) && <CheckSquare className="w-2.5 h-2.5" />}
                      {tipo}S
                    </Button>
                  ))}
                </div>

                <Separator className="my-2" />
                
                <div className="max-h-60 overflow-y-auto pr-1">
                  <div className="px-2 pb-2">
                    <span className="text-[8px] font-bold text-muted-foreground uppercase">Selección Individual</span>
                  </div>
                  {localAreas.length === 0 ? (
                    <p className="text-[10px] text-center py-4 text-muted-foreground italic">No hay áreas para filtrar</p>
                  ) : (
                    localAreas.map(area => (
                      <div 
                        key={area.id} 
                        className="flex items-center space-x-2 p-2 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                        onClick={() => toggleAreaSelection(area.id)}
                      >
                        <Checkbox 
                          id={`filter-area-${area.id}`} 
                          checked={selectedAreaIds.includes(area.id)}
                          onCheckedChange={() => toggleAreaSelection(area.id)}
                        />
                        <div className="flex-1 overflow-hidden">
                           <p className="text-[10px] font-black uppercase truncate leading-tight">{area.nombre || "Sin Nombre"}</p>
                           <p className="text-[8px] text-slate-400 font-bold uppercase">{area.tipo}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </PopoverContent>
          </Popover>
          {selectedAreaIds.length > 0 && (
            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => setSelectedAreaIds([])}
              className="h-10 w-10 text-muted-foreground hover:text-red-500 bg-slate-50 rounded-lg"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <Card className="bg-slate-900 text-white border-none shadow-xl rounded-2xl overflow-hidden">
          <CardHeader className="bg-white/5 py-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-indigo-400" />
              <CardTitle className="text-[10px] font-black uppercase tracking-widest text-white/80">Resumen de Selección</CardTitle>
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
                       <span className="text-xs font-black">{summaryStats.comisionado.puntos}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">Pts Uso</span>
                    </div>
                    <div className="flex flex-col text-right">
                       <span className="text-xs font-black">{summaryStats.comisionado.partes}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">Num Partes</span>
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
                       <span className="text-xs font-black">{summaryStats.glt.puntos}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">Pts Uso</span>
                    </div>
                    <div className="flex flex-col text-right">
                       <span className="text-xs font-black">{summaryStats.glt.partes}</span>
                       <span className="text-[7px] font-bold uppercase opacity-60">Num Partes</span>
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
            <div className="flex gap-2">
              <Button onClick={handleAddArea} size="sm" variant="outline" className="h-8 text-[10px] font-bold border-slate-300">
                <Plus className="w-3.5 h-3.5 mr-1" /> Añadir
              </Button>
              <Button onClick={handleSave} size="sm" className="h-8 bg-slate-800 hover:bg-slate-900 text-[10px] font-bold">
                <Save className="w-3.5 h-3.5 mr-1" /> Guardar
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {filteredAreas.length === 0 ? (
            <Card className="border-dashed py-12 flex flex-col items-center justify-center text-muted-foreground bg-white">
              <Route className="w-10 h-10 opacity-10 mb-2" />
              <p className="text-xs font-bold uppercase tracking-widest text-center px-6">
                {selectedAreaIds.length > 0 ? "No hay áreas que coincidan con los filtros" : "Sin tramos registrados en esta nave"}
              </p>
              {!isReadOnly && selectedAreaIds.length === 0 && <Button variant="link" size="sm" onClick={handleAddArea} className="text-[10px] font-bold mt-2">Crear el primero</Button>}
            </Card>
          ) : (
            filteredAreas.map((area) => (
              <Card key={area.id} className="shadow-sm border-none ring-1 ring-border overflow-hidden bg-white">
                <CardHeader className="bg-slate-50 border-b py-3 px-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-col flex-1 gap-1">
                      <div className="flex items-center gap-2">
                        <Settings2 className="w-4 h-4 text-slate-500" />
                        {isReadOnly ? (
                          <span className="text-xs font-black text-slate-700 uppercase">{area.nombre}</span>
                        ) : (
                          <Input 
                            placeholder="Nombre del Área" 
                            value={area.nombre}
                            onChange={(e) => handleUpdateArea(area.id, 'nombre', e.target.value)}
                            className="h-7 text-[11px] font-black uppercase border-none bg-transparent focus-visible:ring-0 p-0"
                          />
                        )}
                      </div>
                      {!isReadOnly && (
                        <Select value={area.tipo} onValueChange={(v) => handleUpdateArea(area.id, 'tipo', v as TramoTipo)}>
                           <SelectTrigger className="h-6 w-fit text-[8px] font-black uppercase bg-white/50 border-slate-200 py-0 px-2 rounded-full">
                              <SelectValue />
                           </SelectTrigger>
                           <SelectContent>
                              {TIPOS.map(t => <SelectItem key={t} value={t} className="text-[10px] uppercase">{t}</SelectItem>)}
                           </SelectContent>
                        </Select>
                      )}
                      {isReadOnly && (
                        <span className="text-[8px] font-black uppercase text-indigo-500 bg-indigo-50 w-fit px-2 py-0.5 rounded-full ml-6">
                          {area.tipo}
                        </span>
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

        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex gap-3 items-start shadow-sm">
          <Info className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
          <p className="text-[10px] text-muted-foreground leading-snug">
            {isReadOnly 
              ? "Resumen consolidado de todos los tramos operativos. Utiliza el filtro para ver áreas específicas."
              : "Registra los ramales y mercados. Asigna un tipo para habilitar los filtros del resumen."}
          </p>
        </div>
      </div>
    </div>
  );
}
