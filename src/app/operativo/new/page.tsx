
"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOperativoStore } from '@/lib/operativo-store';
import { getCurrentShift } from '@/lib/shift-utils';
import { Nave, Shift } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Save, Users, Calendar as CalendarIcon, Clock, User } from 'lucide-react';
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
  const [ausentismo, setAusentismo] = useState('0');
  const [tiempoExtra, setTiempoExtra] = useState('0');
  const [notes, setNotes] = useState('');
  const [createdBy, setCreatedBy] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setShift(getCurrentShift() as Shift);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdBy || !date) return;

    setIsSubmitting(true);
    
    try {
      addRegistro({
        date,
        nave,
        shift,
        ausentismoCount: parseInt(ausentismo) || 0,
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
          <CardDescription className="text-[11px]">Control de ausentismo y horas extra por nave.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-5">
            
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

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ausentismo" className="text-xs uppercase font-bold tracking-wider text-red-600">Ausentismos</Label>
                <Input
                  id="ausentismo"
                  type="number"
                  min="0"
                  value={ausentismo}
                  onChange={(e) => setAusentismo(e.target.value)}
                  className="h-11 font-bold text-center text-lg"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="extra" className="text-xs uppercase font-bold tracking-wider text-orange-600">Horas Extra</Label>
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
