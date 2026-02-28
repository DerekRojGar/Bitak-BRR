
"use client"

import { useState, useEffect, useMemo } from 'react';
import { usePuntosStore } from '@/lib/puntos-store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { format, isToday, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { ClipboardCheck, TrendingUp, AlertCircle, CheckCircle2, Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import { exportPuntosToCSV } from '@/lib/export-utils';

export default function ReportPage() {
  const { puntos, isLoaded } = usePuntosStore();
  const [isMounted, setIsMounted] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setIsMounted(true);
    setCurrentDate(new Date());
  }, []);

  const stats = useMemo(() => {
    if (!isMounted || !isLoaded) return { 
      todayCount: 0, 
      statusCounts: { Open: 0, 'In Progress': 0, Closed: 0 }, 
      chartData: [], 
      completionRate: 0 
    };

    const todayPuntos = puntos.filter(p => p.createdAt && isToday(parseISO(p.createdAt)));
    
    const statusCounts = {
      Open: puntos.filter(p => p.status === 'Open').length,
      'In Progress': puntos.filter(p => p.status === 'In Progress').length,
      Closed: puntos.filter(p => p.status === 'Closed').length,
    };

    const chartData = [
      { name: 'Abiertos', value: statusCounts.Open, color: '#3F51B5' },
      { name: 'En Progreso', value: statusCounts['In Progress'], color: '#FF9800' },
      { name: 'Cerrados', value: statusCounts.Closed, color: '#4CAF50' },
    ].filter(d => d.value > 0);

    const completionRate = puntos.length > 0 
      ? Math.round((statusCounts.Closed / puntos.length) * 100) 
      : 0;

    return { todayCount: todayPuntos.length, statusCounts, chartData, completionRate };
  }, [puntos, isMounted, isLoaded]);

  if (!isMounted || !isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleExport = () => {
    exportPuntosToCSV(puntos);
  };

  return (
    <div className="p-4 pb-24 space-y-6 md:max-w-md md:mx-auto animate-in fade-in duration-500">
      <header className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-primary font-headline">Reporte Diario</h1>
          <p className="text-muted-foreground text-sm">
            {currentDate ? format(currentDate, "EEEE, d 'de' MMMM", { locale: es }) : "Cargando fecha..."}
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleExport}
          className="h-10 gap-2 border-green-600 text-green-600 hover:bg-green-50 shadow-sm"
          disabled={puntos.length === 0}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Excel
        </Button>
      </header>

      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-primary text-primary-foreground shadow-md border-none overflow-hidden relative">
          <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <CardContent className="pt-6 relative z-10">
            <div className="flex flex-col items-center text-center space-y-1">
              <span className="text-3xl font-bold">{stats.todayCount}</span>
              <span className="text-[10px] uppercase tracking-tighter opacity-80 font-bold">Puntos Hoy</span>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-accent text-accent-foreground shadow-md border-none overflow-hidden relative">
          <div className="absolute bottom-0 left-0 w-12 h-12 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />
          <CardContent className="pt-6 relative z-10">
            <div className="flex flex-col items-center text-center space-y-1">
              <span className="text-3xl font-bold">{stats.completionRate}%</span>
              <span className="text-[10px] uppercase tracking-tighter opacity-80 font-bold">Eficiencia</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="shadow-sm border-none ring-1 ring-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2 font-headline">
            <TrendingUp className="h-5 w-5 text-primary" />
            Estado General
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[200px] w-full">
            {puntos.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stats.chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {stats.chartData.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend verticalAlign="bottom" height={36}/>
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm italic">
                Sin datos suficientes para graficar.
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-bold font-headline">Resumen Operativo</h2>
        <Card className="shadow-sm border-none ring-1 ring-border">
          <CardContent className="pt-6 space-y-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-2 font-medium"><AlertCircle className="h-4 w-4 text-blue-600" /> Abiertos</span>
                <span className="font-bold">{stats.statusCounts.Open}</span>
              </div>
              <Progress value={(stats.statusCounts.Open / puntos.length) * 100 || 0} className="h-2 bg-blue-100" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-2 font-medium"><TrendingUp className="h-4 w-4 text-accent" /> En Progreso</span>
                <span className="font-bold">{stats.statusCounts['In Progress']}</span>
              </div>
              <Progress value={(stats.statusCounts['In Progress'] / puntos.length) * 100 || 0} className="h-2 bg-orange-100" />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="flex items-center gap-2 font-medium"><CheckCircle2 className="h-4 w-4 text-green-600" /> Cerrados</span>
                <span className="font-bold">{stats.statusCounts.Closed}</span>
              </div>
              <Progress value={(stats.statusCounts.Closed / puntos.length) * 100 || 0} className="h-2 bg-green-100" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-4 items-center shadow-sm">
        <div className="h-10 w-10 bg-primary/10 text-primary rounded-full flex items-center justify-center shrink-0">
          <ClipboardCheck className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold text-primary">Conclusión del Día</p>
          <p className="text-xs text-muted-foreground leading-tight">
            {stats.completionRate > 70 
              ? "Excelente rendimiento. Los puntos se están cerrando eficientemente." 
              : "Se recomienda priorizar los puntos en progreso para evitar cuellos de botella."}
          </p>
        </div>
      </div>
    </div>
  );
}
