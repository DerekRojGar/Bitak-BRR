import { Punto } from './types';
import { format, parseISO, differenceInDays, isBefore, startOfDay, isValid } from 'date-fns';

/**
 * Convierte un array de puntos a formato CSV optimizado para análisis estadístico e histórico.
 * Utiliza punto y coma (;) para compatibilidad directa con Excel en regiones latinas.
 */
export function exportPuntosToCSV(puntos: Punto[]) {
  if (!puntos || puntos.length === 0) return;

  const headers = [
    'ID Registro',
    'Nave',
    'Responsable Asignado',
    'Registrado Por',
    'Cerrado Por',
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

    let daysElapsed = 0;
    if (createdAt && isValid(createdAt)) {
      const endDate = (p.status === 'Closed' && closedAt && isValid(closedAt)) ? closedAt : today;
      daysElapsed = differenceInDays(startOfDay(endDate), startOfDay(createdAt));
    }

    let semaforo = 'En Tiempo';
    if (p.status === 'Closed') {
      semaforo = 'Cerrado';
    } else if (targetDate && isValid(targetDate) && isBefore(startOfDay(targetDate), startOfDay(today))) {
      semaforo = 'Vencido';
    }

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
      p.createdBy,
      p.closedBy || '',
      p.shift,
      p.status,
      semaforo,
      `"${p.description.replace(/"/g, '""').replace(/\n/g, ' ')}"`,
      p.createdAt ? format(parseISO(p.createdAt), 'yyyy-MM-dd HH:mm') : '',
      p.targetClosureDate ? format(parseISO(p.targetClosureDate), 'yyyy-MM-dd') : '',
      p.closedAt ? format(parseISO(p.closedAt), 'yyyy-MM-dd HH:mm') : '',
      p.closingComment ? `"${p.closingComment.replace(/"/g, '""').replace(/\n/g, ' ')}"` : '',
      daysElapsed,
      cumplimiento
    ];
  });

  const csvContent = [
    headers.join(';'),
    ...rows.map(row => row.join(';'))
  ].join('\n');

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
