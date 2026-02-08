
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
import { Sparkles, Loader2, ArrowLeft, Save, AlertCircle } from 'lucide-react';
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
    
    // Generamos un ID de Firestore válido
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
      addPunto(newPunto);
      // Redirección inmediata para experiencia fluida
      router.push('/');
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

      {!isFormReady && (
        <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg flex items-center gap-3 text-amber-800 text-xs animate-pulse">
          <AlertCircle className="h-4 w-4 shrink-0" />
          Conectando con la base de datos...
        </div>
      )}

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Detalles del Punto</CardTitle>
          <CardDescription>
            Turno actual: {currentShift || '...'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="description">Descripción</Label>
              <Textarea
                id="description"
                placeholder="Ej. Revisión de válvulas..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[100px]"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Nave</Label>
                <Select value={nave} onValueChange={(v) => setNave(v as Nave)}>
                  <SelectTrigger>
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
                  <SelectTrigger>
                    <SelectValue placeholder="Responsable" />
                  </SelectTrigger>
                  <SelectContent>
                    {RESPONSABLES.map(r => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4 p-4 bg-blue-50/50 rounded-lg border border-blue-100">
              <div className="flex justify-between items-center">
                <Label htmlFor="targetDate" className="text-blue-900 font-semibold">Cierre Objetivo</Label>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="h-8 gap-2 bg-white text-primary border-primary/20"
                  onClick={handleSuggestDate}
                  disabled={!description || isSuggesting}
                >
                  {isSuggesting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Sugerir
                </Button>
              </div>
              
              <Input
                id="targetDate"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="bg-white"
                required
              />

              {suggestionReason && (
                <div className="text-[11px] text-blue-700 italic bg-blue-100/50 p-2 rounded">
                  <strong>AI:</strong> {suggestionReason}
                </div>
              )}
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 text-lg shadow-lg font-bold gap-2"
              disabled={!isFormReady || isSubmitting}
            >
              {isSubmitting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  Guardar Punto
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
