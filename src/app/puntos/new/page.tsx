"use client"

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePuntosStore } from '@/lib/puntos-store';
import { getCurrentShift } from '@/lib/shift-utils';
import { Punto, Shift } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Sparkles, Loader2, CalendarIcon, ArrowLeft } from 'lucide-react';
import { suggestClosureDate } from '@/ai/flows/suggest-closure-dates';
import { format } from 'date-fns';
import Link from 'next/link';

export default function NewPuntoPage() {
  const router = useRouter();
  const { addPunto, puntos } = usePuntosStore();
  const [description, setDescription] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestionReason, setSuggestionReason] = useState('');

  const handleSuggestDate = async () => {
    if (!description) return;
    setIsSuggesting(true);
    try {
      // Provide some context to the AI based on existing puntos if possible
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !targetDate) return;

    const newPunto: Punto = {
      id: crypto.randomUUID(),
      description,
      createdAt: new Date().toISOString(),
      shift: getCurrentShift(),
      targetClosureDate: targetDate,
      status: 'Open'
    };

    addPunto(newPunto);
    router.push('/puntos');
  };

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

      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-lg">Detalles del Punto</CardTitle>
          <CardDescription>
            Turno actual detectado: {getCurrentShift()}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="description">Descripción del Punto de Seguimiento</Label>
              <Textarea
                id="description"
                placeholder="Ej. Revisión de válvulas de presión en zona A..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[120px]"
                required
              />
            </div>

            <div className="space-y-4 p-4 bg-blue-50/50 rounded-lg border border-blue-100">
              <div className="flex justify-between items-center">
                <Label htmlFor="targetDate" className="text-blue-900 font-semibold">Fecha de Cierre Objetivo</Label>
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="h-8 gap-2 bg-white text-primary border-primary/20 hover:bg-primary/5"
                  onClick={handleSuggestDate}
                  disabled={!description || isSuggesting}
                >
                  {isSuggesting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  Sugerir con AI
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
                <div className="text-[11px] text-blue-700 italic bg-blue-100/50 p-2 rounded animate-in fade-in slide-in-from-top-1">
                  <strong>AI:</strong> {suggestionReason}
                </div>
              )}
            </div>

            <Button type="submit" className="w-full h-12 text-lg shadow-lg font-bold" disabled={!description || !targetDate}>
              Guardar Punto
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}