"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOperativoStore } from '@/lib/operativo-store';
import { getCurrentShift } from '@/lib/shift-utils';
import { Nave, Shift, AusentismoBreakdown, ExtraHoursBreakdown, Responsable } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Save, Users, Calendar as CalendarIcon, Clock, User, Briefcase, Timer, Calculator } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const NAVES: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Nave 103', 'Nave 109', 'Todos'];

const RESPONSABLES: Responsable[] = [
  'Andrea Flores', 'Arturo Sánchez', 'Benigno Rojas', 'Francisco Sánchez',
  'Gabino Baez', 'Guadalupe Zuñiga', 'Guillermo Reyes', 'Juan Rosas',
  'Keivin Rojas', 'Marco Bueno', 'Miguel Cuevas', 'Obed Gutiérrez',
  'Paul Ahuatzi', 'Renato Casco', 'Todos'
].sort() as Responsable[];

const PUESTOS: (keyof AusentismoBreakdown)[] = [
  'almacenista',
  'seguidor',
  'tractorista',
  'montacarguista',
  'supervisor',
  'jefeArea'
];

const PUESTO_LABELS: Record<keyof AusentismoBreakdown, string> = {
  almacenista: 'Almacenista',
  seguidor: 'Seguidor',
  tractorista: 'Tractorista',
  montacarguista: 'Montacarguista',
  supervisor: 'Supervisor',
  jefeArea: 'Jefe de Área'
};

// Local types for form state that allow empty strings
type AbsenceFormState = Record<keyof AusentismoBreakdown, number | "">;
type ExtraFormState = Record<keyof ExtraHoursBreakdown, number | "">;

export default function NewRegistroOperativoPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { addRegistro } = useOperativoStore();
  
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [nave, setNave] = useState<Nave>('Nave 04');
  const [shift, setShift] = useState<Shift>(1);
  const [notes, setNotes] = useState('');
  const [createdBy, setCreatedBy] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Breakdown states initialized as empty strings
  const [absences, setAbsences] = useState<AbsenceFormState>({
    almacenista: "",
    seguidor: "",
    tractorista: "",
    montacarguista: "",
    supervisor: "",
    jefeArea: ""
  });

  const [extraHours, setExtraHours] = useState<ExtraFormState>({
    almacenista: "",
    seguidor: "",
    tractorista: "",
    montacarguista: "",
    supervisor: "",
    jefeArea: ""
  });

  useEffect(() => {
    setShift(getCurrentShift() as Shift);
  }, []);

  const handleAbsenceChange = (field: keyof AusentismoBreakdown, value: string) => {
    if (value === "") {
      setAbsences(prev => ({ ...prev, [field]: "" }));
    } else {
      const num = parseInt(value);
      setAbsences(prev => ({ ...prev, [field]: isNaN(num) ? "" : num }));
    }
  };

  const handleExtraChange = (field: keyof ExtraHoursBreakdown, value: string) => {
    if (value === "") {
      setExtraHours(prev => ({ ...prev, [field]: "" }));
    } else {
      const num = parseFloat(value);
      setExtraHours(prev => ({ ...prev, [field]: isNaN(num) ? "" : num }));
    }
  };

  const totalAusentismo = Object.values(absences).reduce((a, b) => Number(a) + Number(b || 0), 0);
  const totalExtraHours = Object.values(extraHours).reduce((a, b) => Number(a) + Number(b || 0), 0);
  const totalBalance = totalExtraHours - totalAusentismo;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdBy || !date) return;

    setIsSubmitting(true);
    
    // Normalize empty strings to 0 for storage
    const normalizedAbsences: AusentismoBreakdown = Object.keys(absences).reduce((acc, key) => {
      acc[key as keyof AusentismoBreakdown] = Number(absences[key as keyof AusentismoBreakdown]) || 0;
      return acc;
    }, {} as AusentismoBreakdown);

    const normalizedExtra: ExtraHoursBreakdown = Object.keys(extraHours).reduce((acc, key) => {
      acc[key as keyof ExtraHoursBreakdown] = Number(extraHours[key as keyof ExtraHoursBreakdown]) || 0;
      return acc;
    }, {} as ExtraHoursBreakdown);

    try {
      addRegistro({
        date,
        nave,
        shift,
        ausentismoCount: totalAusentismo,
        ausentismoBreakdown: normalizedAbsences,
        extraHoursBreakdown: normalizedExtra,
        tiempoExtraHours: totalExtraHours,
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
          <CardTitle className="text-base">Métricas por Puesto</CardTitle>
          <CardDescription className="text-[11px]">Control de ausentismo y tiempo extra cubierto.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="date" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Fecha</Label>
                <div className="relative">
                  <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <input
                    id="date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-xs ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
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

            {/* Matrix Section */}
            <div className="space-y-4 p-4 bg-muted/30 rounded-xl border border-dashed">
              <div className="grid grid-cols-4 gap-2 mb-2 px-1">
                 <div className="text-[9px] font-black uppercase text-indigo-700">Puesto</div>
                 <div className="text-[9px] font-black uppercase text-red-600 text-center">Ausente</div>
                 <div className="text-[9px] font-black uppercase text-orange-600 text-center">T. Extra</div>
                 <div className="text-[9px] font-black uppercase text-blue-600 text-center">Balance</div>
              </div>
              
              <div className="space-y-3">
                {PUESTOS.map((puesto) => {
                  const balance = Number(extraHours[puesto] || 0) - Number(absences[puesto] || 0);
                  return (
                    <div key={puesto} className="grid grid-cols-4 items-center gap-2">
                      <Label className="text-[10px] font-bold text-muted-foreground truncate">
                        {PUESTO_LABELS[puesto]}
                      </Label>
                      <Input 
                        type="number" 
                        min="0"
                        value={absences[puesto]} 
                        onChange={(e) => handleAbsenceChange(puesto, e.target.value)}
                        className="h-9 text-center font-bold text-xs p-1"
                        placeholder="0"
                      />
                      <Input 
                        type="number" 
                        step="0.5"
                        min="0"
                        value={extraHours[puesto]} 
                        onChange={(e) => handleExtraChange(puesto, e.target.value)}
                        className="h-9 text-center font-bold text-xs p-1"
                        placeholder="0"
                      />
                      <div className={cn(
                        "h-9 flex items-center justify-center rounded-md font-black text-xs border shadow-inner",
                        balance < 0 ? "bg-red-50 text-red-600 border-red-100" : 
                        balance > 0 ? "bg-green-50 text-green-600 border-green-100" : 
                        "bg-slate-50 text-slate-400 border-slate-100"
                      )}>
                        {balance > 0 ? `+${balance}` : balance}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t mt-3 space-y-2">
                <div className="flex justify-between items-center px-1">
                  <span className="text-[10px] font-bold text-red-600 uppercase">Total Ausencias:</span>
                  <span className="text-base font-black text-red-700">{totalAusentismo}</span>
                </div>
                <div className="flex justify-between items-center px-1">
                  <span className="text-[10px] font-bold text-orange-600 uppercase">Total Tiempo Extra:</span>
                  <span className="text-base font-black text-orange-700">{totalExtraHours}</span>
                </div>
                <div className="flex justify-between items-center px-1 pt-1 border-t border-indigo-100">
                  <span className="text-[10px] font-bold text-blue-600 uppercase">Balance Total:</span>
                  <span className={cn(
                    "text-lg font-black",
                    totalBalance < 0 ? "text-red-700" : totalBalance > 0 ? "text-green-700" : "text-slate-500"
                  )}>
                    {totalBalance > 0 ? `+${totalBalance}` : totalBalance}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Jefe en Turno</Label>
              <div className="relative">
                <Select value={createdBy} onValueChange={setCreatedBy}>
                  <SelectTrigger className="h-10 text-sm">
                    <SelectValue placeholder="Selecciona el Jefe en Turno" />
                  </SelectTrigger>
                  <SelectContent>
                    {RESPONSABLES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Notas / Observaciones</Label>
              <Textarea
                id="notes"
                placeholder="Detalles sobre el personal o cobertura..."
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
