
"use client"

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePuntosStore } from '@/lib/puntos-store';
import { getCurrentShift } from '@/lib/shift-utils';
import { Punto, Nave, Responsable } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Loader2, ArrowLeft, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import { suggestClosureDate } from '@/ai/flows/suggest-closure-dates';
import Link from 'next/link';
import { useUser, useFirestore } from '@/firebase';
import { collection, doc } from 'firebase/firestore';

const NAVES: Nave[] = ['Nave 04', 'Nave 84', 'Nave 81', 'Nave 102', 'Todos'];

const RESPONSABLES: Responsable[] = [
  'Andrea Flores',
  'Arturo Sánchez',
  'Benigno Rojas',
  'Francisco Sánchez',
  'Gabino Baez',
  'Guadalupe Zuñiga',
  'Guillermo Reyes',
  'Juan Rosas',
  'Keivin Rojas',
  'Marco Bueno',
  'Miguel Cuevas',
  'Obed Gutiérrez',
  'Paul Ahuatzi',
  'Renato Casco',
  'Todos'
].sort() as Responsable[];

export default function NewPuntoPage() {
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const { firestore } = useFirestore();
  const { addPunto, puntos } = usePuntosStore();
  
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [nave, setNave] = useState<Nave>('Nave 04');
  const [responsable, setResponsable] = useState<Responsable>('Todos');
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
        ? JSON.stringify(puntos.slice(0, 5).map(p => ({ d: p.description, c: p.createdAt, t: p.targetClosureDate })))
        : "No previous points recorded.";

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !targetDate || !user || !firestore || currentShift === null) return;

    setIsSubmitting(true);
    
    // Generar un ID localmente para asegurar consistencia
    const userPuntosRef = collection(firestore, 'users', user.uid, 'puntos_seguimiento');
    const newDocRef = doc(userPuntosRef);
    const puntoId = newDocRef.id;

    const now = new Date().toISOString();
    
    const newPunto: Punto = {
      id: puntoId,
      description,
      createdAt: now,
      updatedAt: now,
      shift: currentShift as any,
      targetClosureDate: targetDate,
      status: 'Open',
      nave,
      responsable
    };

    try {
      // addPunto es no-bloqueante pero inicia la escritura optimista
      addPunto(newPunto);
      
      // Esperar un breve momento para que el motor optimista de Firestore capture el cambio
      setTimeout(() => {
        router.push('/puntos');
      }, 300);
    } catch (error) {
      console.error("Error al guardar:", error);
      setIsSubmitting(false);
    }
  };

  const isFormReady = !!user && !!firestore && !isUserLoading && currentShift !== null;

  return (
    <div className="p-4 pb-24 space-y-4 md:max-w-md md:mx-auto">
      <div className="flex items-center gap-2 mb-2">
        <Link href="/">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold font-headline text-primary">Nuevo Punto</h1>
      </div>

      {!isFormReady ? (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-center gap-3 text-amber-800 text-xs animate-pulse">
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
          Estableciendo conexión segura...
        </div>
      ) : (
        <div className="bg-green-50 border border-green-200 p-3 rounded-xl flex items-center gap-3 text-green-800 text-xs">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Conexión activa. Listo para registrar.
        </div>
      )}

      <Card className="shadow-md border-none ring-1 ring-border">
        <CardHeader>
          <CardTitle className="text-lg">Detalles Operativos</CardTitle>
          <CardDescription>
            Turno detectado: {currentShift || 'Calculando...'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="description">Descripción del Punto</Label>
              <Textarea
                id="description"
                placeholder="Describe la incidencia o tarea..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[100px] bg-muted/30 focus:bg-background transition-colors"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nave</Label>
                <Select value={nave} onValueChange={(v) => setNave(v as Nave)}>
                  <SelectTrigger className="bg-muted/30">
                    <SelectValue placeholder="Nave" />
                  </SelectTrigger>
                  <SelectContent>
                    {NAVES.map(n => (
                      <SelectItem key={n} value={n}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Responsable</Label>
                <Select value={responsable} onValueChange={(v) => setResponsable(v as Responsable)}>
                  <SelectTrigger className="bg-muted/30">
                    <SelectValue placeholder="Elegir..." />
                  </SelectTrigger>
                  <SelectContent>
                    {RESPONSABLES.map(r => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4 p-4 bg-primary/5 rounded-2xl border border-primary/10">
              <div className="flex justify-between items-center">
                <Label htmlFor="targetDate" className="text-primary font-bold">Cierre Objetivo</Label>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 gap-2 text-primary hover:bg-primary/10"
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
                className="bg-background border-primary/20"
                required
              />

              {suggestionReason && (
                <div className="text-[11px] text-primary/80 italic bg-white p-3 rounded-lg border border-primary/10 shadow-sm animate-in fade-in slide-in-from-top-1">
                  <strong>Recomendación AI:</strong> {suggestionReason}
                </div>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full h-14 text-lg shadow-xl font-bold gap-3 rounded-2xl"
              disabled={!isFormReady || isSubmitting || !description || !targetDate}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  Registrar Punto
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
