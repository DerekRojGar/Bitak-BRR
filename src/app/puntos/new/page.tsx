"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePuntosStore } from '@/lib/puntos-store';
import { getCurrentShift } from '@/lib/shift-utils';
import { Nave, Responsable } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Loader2, ArrowLeft, Save, Database, User } from 'lucide-react';
import { suggestClosureDate } from '@/ai/flows/suggest-closure-dates';
import Link from 'next/link';
import { useFirebase } from '@/firebase';

const NAVES: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Todos'];

const RESPONSABLES: Responsable[] = [
  'Andrea Flores', 'Arturo Sánchez', 'Benigno Rojas', 'Francisco Sánchez',
  'Gabino Baez', 'Guadalupe Zuñiga', 'Guillermo Reyes', 'Juan Rosas',
  'Keivin Rojas', 'Marco Bueno', 'Miguel Cuevas', 'Obed Gutiérrez',
  'Paul Ahuatzi', 'Renato Casco', 'Todos'
].sort() as Responsable[];

export default function NewPuntoPage() {
  const router = useRouter();
  const { addPunto, puntos, isLoaded } = usePuntosStore();
  const { user } = useFirebase();
  
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [nave, setNave] = useState<Nave>('Nave 04');
  const [responsable, setResponsable] = useState<Responsable>('Todos');
  const [createdBy, setCreatedBy] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [suggestionReason, setSuggestionReason] = useState('');
  const [currentShift, setCurrentShift] = useState<number | null>(null);

  useEffect(() => {
    setCurrentShift(getCurrentShift());
  }, []);

  const handleSuggestDate = async () => {
    if (!description) return;
    setIsSuggesting(true);
    try {
      const historicalData = puntos.length > 0 
        ? JSON.stringify(puntos.slice(0, 3).map(p => ({ d: p.description, t: p.targetClosureDate })))
        : "";

      const result = await suggestClosureDate({
        pointDetails: description,
        historicalData
      });

      if (result) {
        setTargetDate(result.suggestedClosureDate);
        setSuggestionReason(result.reasoning);
      }
    } catch (error) {
      console.error("AI Suggestion failed", error);
    } finally {
      setIsSuggesting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !targetDate || !createdBy || currentShift === null || !user) return;

    setIsSubmitting(true);
    
    addPunto({
      description,
      shift: currentShift as any,
      targetClosureDate: targetDate,
      status: 'Open',
      nave,
      responsable,
      createdBy: createdBy.trim().split(' ')[0] // Asegurar solo primer nombre
    });

    router.push('/puntos');
  };

  return (
    <div className="p-4 pb-24 space-y-4 md:max-w-md md:mx-auto">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold font-headline text-primary">Nuevo Punto</h1>
        </div>
        <div className="flex items-center gap-1 text-[10px] text-blue-600 font-bold">
          <Database className="h-3 w-3" /> En Línea
        </div>
      </div>

      <Card className="shadow-md border-none ring-1 ring-border overflow-hidden">
        <CardHeader className="bg-muted/30 pb-4">
          <CardTitle className="text-base">Registro de Turno {currentShift || '...'}</CardTitle>
          <CardDescription className="text-[11px]">Sincronización automática con la cuenta.</CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {!isLoaded ? (
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-xs text-muted-foreground">Sincronizando base de datos...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="createdBy" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Tu Nombre (Solo Nombre)</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="createdBy"
                    placeholder="Ej: Juan"
                    value={createdBy}
                    onChange={(e) => setCreatedBy(e.target.value)}
                    className="pl-10 text-sm focus:ring-primary h-11"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="description" className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Descripción</Label>
                <Textarea
                  id="description"
                  placeholder="¿Qué sucedió en este punto?"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="min-h-[90px] text-sm focus:ring-primary"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Nave</Label>
                  <Select value={nave} onValueChange={(v) => setNave(v as Nave)}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NAVES.map(n => <SelectItem key={n} value={n} className="text-xs">{n}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs uppercase font-bold tracking-wider text-muted-foreground">Responsable</Label>
                  <Select value={responsable} onValueChange={(v) => setResponsable(v as Responsable)}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {RESPONSABLES.map(r => <SelectItem key={r} value={r} className="text-xs">{r}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="p-3 bg-primary/5 rounded-xl border border-primary/10 space-y-3">
                <div className="flex justify-between items-center">
                  <Label htmlFor="targetDate" className="text-xs font-bold text-primary">Cierre Objetivo</Label>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="sm" 
                    className="h-7 text-[10px] gap-1.5 text-primary hover:bg-primary/10 px-2"
                    onClick={handleSuggestDate}
                    disabled={!description || isSuggesting}
                  >
                    {isSuggesting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                    AI Sugerir
                  </Button>
                </div>
                
                <Input
                  id="targetDate"
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="h-9 text-xs"
                  required
                />

                {suggestionReason && (
                  <div className="text-[10px] leading-tight text-primary/70 italic bg-white/80 p-2 rounded-lg border border-primary/5">
                    <strong>AI:</strong> {suggestionReason}
                  </div>
                )}
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-sm font-bold gap-2 rounded-xl shadow-lg"
                disabled={isSubmitting || !description || !targetDate || !createdBy}
              >
                <Save className="h-4 w-4" />
                Guardar en la Nube
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
