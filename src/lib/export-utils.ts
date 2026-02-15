import { Punto } from './types';
import { format, parseISO, differenceInDays, isBefore, startOfDay, isValid } from 'date-fns';

/**
 * Convierte un array de puntos a formato CSV optimizado para análisis estadístico e histórico.
 * Utiliza punto y coma (;) para compatibilidad directa con Excel en regiones latinas.
 */
export function exportPuntosToCSV(puntos: Punto[]) {
  if (!puntos || puntos.length === 0) return;

  // Encabezados optimizados para tablas dinámicas y análisis histórico
  const headers = [
    'ID Registro',
    'Nave',
    'Responsable',
    'Turno',
    'Estatus Actual',
    'Alerta (Semaforo)',
    'Descripcion del Punto',
    'Fecha de Creacion',
    'Fecha Meta Cierre',
    'Fecha de Cierre Real',
    'Comentario de Cierre',
    'Dias Totales Abierto',
    'Indicador Cumplimiento'
  ];

  const rows = puntos.map(p => {
    const today = new Date();
    const createdAt = p.createdAt ? parseISO(p.createdAt) : null;
    const targetDate = p.targetClosureDate ? parseISO(p.targetClosureDate) : null;
    const closedAt = p.closedAt ? parseISO(p.closedAt) : null;

    // 1. Cálculo de Días Abierto: (Cierre - Creación) o (Hoy - Creación)
    let daysElapsed = 0;
    if (createdAt && isValid(createdAt)) {
      const endDate = (p.status === 'Closed' && closedAt && isValid(closedAt)) ? closedAt : today;
      daysElapsed = differenceInDays(startOfDay(endDate), startOfDay(createdAt));
    }

    // 2. Determinación de Semáforo para el histórico
    let semaforo = 'En Tiempo';
    if (p.status === 'Closed') {
      semaforo = 'Cerrado';
    } else if (targetDate && isValid(targetDate) && isBefore(startOfDay(targetDate), startOfDay(today))) {
      semaforo = 'Vencido';
    }

    // 3. Indicador de Cumplimiento para KPI
    let cumplimiento = 'Pendiente';
    if (p.status === 'Closed' && closedAt && isValid(closedAt) && targetDate && isValid(targetDate)) {
      cumplimiento = (isBefore(startOfDay(closedAt), startOfDay(targetDate)) || 
                     format(closedAt, 'yyyy-MM-dd') === format(targetDate, 'yyyy-MM-dd'))
                     ? 'Cumplido' : 'Fuera de Tiempo';
    } else if (p.status !== 'Closed' && targetDate && isValid(targetDate)) {
      cumplimiento = (isBefore(startOfDay(today), startOfDay(targetDate)) || 
                     format(today, 'yyyy-MM-dd') === format(targetDate, 'yyyy-MM-dd'))
                     ? 'En Tiempo' : 'Atrasado';
    }

    return [
      p.id,
      p.nave,
      p.responsable,
      p.shift,
      p.status,
      semaforo,
      `"${p.description.replace(/"/g, '""').replace(/\n/g, ' ')}"`, // Limpiar descripción de saltos de línea
      p.createdAt ? format(parseISO(p.createdAt), 'yyyy-MM-dd HH:mm') : '',
      p.targetClosureDate ? format(parseISO(p.targetClosureDate), 'yyyy-MM-dd') : '',
      p.closedAt ? format(parseISO(p.closedAt), 'yyyy-MM-dd HH:mm') : '',
      p.closingComment ? `"${p.closingComment.replace(/"/g, '""').replace(/\n/g, ' ')}"` : '',
      daysElapsed,
      cumplimiento
    ];
  });

  // Construir contenido CSV
  const csvContent = [
    headers.join(';'),
    ...rows.map(row => row.join(';'))
  ].join('\n');

  // Crear Blob y descargar (incluyendo BOM \uFEFF para que Excel detecte UTF-8 correctamente)
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Bitacora_PuntoFijo_Historico_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
