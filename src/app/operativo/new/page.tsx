
"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOperativoStore } from '@/lib/operativo-store';
import { getCurrentShift } from '@/lib/shift-utils';
import { Nave, Shift, AusentismoBreakdown } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Save, Users, Calendar as CalendarIcon, Clock, User, Briefcase } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';

const NAVES: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109'];

export default function NewRegistroOperativoPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { addRegistro } = useOperativoStore();
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [nave, setNave] = useState<Nave>('Nave 04');
  const [shift, setShift] = useState<Shift>(1);
  const [tiempoExtra, setTiempoExtra] = useState('0');
  const [notes, setNotes] = useState('');
  const [createdBy, setCreatedBy] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Breakdown state
  const [breakdown, setBreakdown] = useState<AusentismoBreakdown>({
    almacenista: 0,
    seguidor: 0,
    tractorista: 0,
    montacarguista: 0,
    supervisor: 0,
    jefeArea: 0
  });

  useEffect(() => {
    setShift(getCurrentShift() as Shift);
  }, []);

  const handleBreakdownChange = (field: keyof AusentismoBreakdown, value: string) => {
    const num = parseInt(value) || 0;
    setBreakdown(prev => ({ ...prev, [field]: num }));
  };

  const totalAusentismo = Object.values(breakdown).reduce((a, b) => a + b, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdBy || !date) return;

    setIsSubmitting(true);
    
    try {
      addRegistro({
        date,
        nave,
        shift,
        ausentismoCount: totalAusentismo,
        ausentismoBreakdown: breakdown,
        tiempoExtraHours: parseFloat(tiempoExtra) || 0,
        notes,
        createdBy: createdBy.trim().split(' ')[0],
      });

      toast({
        title: "Registro operativo guardado",
        description: "Se ha almacenado localmente en el dispositivo.",
      });

      router.push('/operativo');
    } catch (error) {
      setIsSubmitting(false);
      toast({
        variant: "destructive",
        title: "Error al guardar",
        description: "Hubo un problema con la base de datos local.",
      });
    }
  };

  return (
    <div className="p-4 pb-24 space-y-4 md:max-w-md md:mx-auto">
      <div className="flex items-center gap-2 mb-2">
        <Link href="/operativo">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-xl font-bold font-headline text-indigo-700">Registro Diario</h1>
      </div>

      <Card className="shadow-md border-none ring-1 ring-border">
        <CardHeader className="bg-indigo-50/50 pb-4">
          <CardTitle className="text-base">Métricas Operativas</CardTitle>
          <CardDescription className="text-[11px]">Control de ausentismo por puesto y horas extra.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="date" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Fecha</Label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="pl-10 h-10 text-xs"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Turno</Label>
                <Select value={shift.toString()} onValueChange={(v) => setShift(parseInt(v) as Shift)}>
                  <SelectTrigger className="h-10 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1ero (Mañana)</SelectItem>
                    <SelectItem value="2">2do (Tarde)</SelectItem>
                    <SelectItem value="3">3ero (Noche)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Nave</Label>
              <Select value={nave} onValueChange={(v) => setNave(v as Nave)}>
                <SelectTrigger className="h-10 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {NAVES.map(n => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Breakdown Section */}
            <div className="space-y-4 p-4 bg-muted/30 rounded-xl border border-dashed">
              <div className="flex items-center gap-2 mb-2">
                <Briefcase className="h-4 w-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-indigo-700">Ausentismo por Puesto</h3>
              </div>
              
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Almacenista</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={breakdown.almacenista} 
                    onChange={(e) => handleBreakdownChange('almacenista', e.target.value)}
                    className="h-9 text-center font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Seguidor</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={breakdown.seguidor} 
                    onChange={(e) => handleBreakdownChange('seguidor', e.target.value)}
                    className="h-9 text-center font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Tractorista</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={breakdown.tractorista} 
                    onChange={(e) => handleBreakdownChange('tractorista', e.target.value)}
                    className="h-9 text-center font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Montacarguista</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={breakdown.montacarguista} 
                    onChange={(e) => handleBreakdownChange('montacarguista', e.target.value)}
                    className="h-9 text-center font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Supervisor</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={breakdown.supervisor} 
                    onChange={(e) => handleBreakdownChange('supervisor', e.target.value)}
                    className="h-9 text-center font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase font-semibold text-muted-foreground">Jefe de Área</Label>
                  <Input 
                    type="number" 
                    min="0"
                    value={breakdown.jefeArea} 
                    onChange={(e) => handleBreakdownChange('jefeArea', e.target.value)}
                    className="h-9 text-center font-bold"
                  />
                </div>
              </div>

              <div className="pt-2 border-t mt-2 flex justify-between items-center">
                <span className="text-xs font-bold text-red-600 uppercase">Total Ausencias:</span>
                <span className="text-lg font-black text-red-700">{totalAusentismo}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="extra" className="text-xs uppercase font-bold tracking-wider text-orange-600">Horas Extra Totales</Label>
              <Input
                id="extra"
                type="number"
                step="0.5"
                min="0"
                value={tiempoExtra}
                onChange={(e) => setTiempoExtra(e.target.value)}
                className="h-11 font-bold text-center text-lg"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="createdBy" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Registrado Por</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="createdBy"
                  placeholder="Ej: KEIVIN"
                  value={createdBy}
                  onChange={(e) => setCreatedBy(e.target.value)}
                  className="pl-10 h-10 text-sm"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Notas / Observaciones</Label>
              <Textarea
                id="notes"
                placeholder="Detalles sobre el personal..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[80px] text-sm"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 bg-indigo-700 hover:bg-indigo-800 text-sm font-bold gap-2 rounded-xl shadow-lg"
              disabled={isSubmitting || !createdBy}
            >
              <Save className="h-4 w-4" />
              Guardar Registro
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
