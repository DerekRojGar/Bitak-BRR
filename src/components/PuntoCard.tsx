
"use client"

import { Punto, PuntoStatus } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, CheckCircle2, CircleDashed, Timer, Trash2, MapPin, User } from 'lucide-react';
import { format, parseISO, isValid } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PuntoCardProps {
  punto: Punto;
  onStatusChange?: (id: string, status: PuntoStatus) => void;
  onDelete?: (id: string) => void;
}

export default function PuntoCard({ punto, onStatusChange, onDelete }: PuntoCardProps) {
  const statusColors = {
    'Open': 'bg-blue-100 text-blue-700 border-blue-200',
    'In Progress': 'bg-orange-100 text-orange-700 border-orange-200',
    'Closed': 'bg-green-100 text-green-700 border-green-200',
  };

  const safeFormatDate = (dateStr: string | undefined, formatStr: string) => {
    if (!dateStr) return 'No registrada';
    try {
      const date = parseISO(dateStr);
      if (!isValid(date)) return 'Fecha inválida';
      return format(date, formatStr, { locale: es });
    } catch (e) {
      return 'Error de fecha';
    }
  };

  return (
    <Card className="overflow-hidden border-l-4 shadow-sm" style={{ borderLeftColor: punto.status === 'Open' ? '#3F51B5' : punto.status === 'In Progress' ? '#FF9800' : '#4CAF50' }}>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <Badge variant="outline" className={cn("font-medium", statusColors[punto.status])}>
            {punto.status === 'Open' && <CircleDashed className="w-3 h-3 mr-1" />}
            {punto.status === 'In Progress' && <Timer className="w-3 h-3 mr-1" />}
            {punto.status === 'Closed' && <CheckCircle2 className="w-3 h-3 mr-1" />}
            {punto.status}
          </Badge>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
              T{punto.shift}
            </span>
            {onDelete && (
              <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => onDelete(punto.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        <CardTitle className="text-lg leading-tight mt-2 font-headline">
          {punto.description}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-xs font-medium bg-muted/50 p-2 rounded-lg">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span className="truncate">{punto.nave}</span>
          </div>
          <div className="flex items-center gap-2 text-xs font-medium bg-muted/50 p-2 rounded-lg">
            <User className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">{punto.responsable}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-[10px] uppercase tracking-wider font-bold">
          <div className="flex flex-col gap-1">
            <div className="flex items-center text-muted-foreground">
              <Calendar className="w-3 h-3 mr-1" />
              Creado
            </div>
            <p className="text-foreground">
              {safeFormatDate(punto.createdAt, 'dd/MM/yy HH:mm')}
            </p>
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center text-muted-foreground">
              <Clock className="w-3 h-3 mr-1" />
              Último Cambio
            </div>
            <p className="text-foreground">
              {safeFormatDate(punto.updatedAt, 'dd/MM/yy HH:mm')}
            </p>
          </div>
        </div>

        <div className="pt-2 border-t text-xs">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Meta de Cierre:</span>
            <span className="font-semibold">{safeFormatDate(punto.targetClosureDate, 'dd MMM yyyy')}</span>
          </div>
        </div>

        {onStatusChange && (
          <div className="flex gap-2 mt-2">
            {punto.status !== 'Open' && (
              <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8" onClick={() => onStatusChange(punto.id, 'Open')}>
                Abrir
              </Button>
            )}
            {punto.status !== 'In Progress' && (
              <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8 border-accent text-accent hover:bg-accent/10" onClick={() => onStatusChange(punto.id, 'In Progress')}>
                En Progreso
              </Button>
            )}
            {punto.status !== 'Closed' && (
              <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8 border-green-600 text-green-600 hover:bg-green-50" onClick={() => onStatusChange(punto.id, 'Closed')}>
                Cerrar
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
