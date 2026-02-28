import { Punto, RegistroOperativo } from './types';
import { format, parseISO, differenceInDays, isBefore, startOfDay, isValid } from 'date-fns';

/**
 * Escapes a value for use in a CSV file, according to RFC 4180.
 * - Encloses fields in double quotes if they contain commas, newlines, or double quotes.
 * - Escapes double quotes within the field by doubling them.
 */
const escapeCsvValue = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) {
    return '';
  }
  const stringValue = String(value);
  
  if (/[",\n]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  
  return stringValue;
};

/**
 * Convierte un array de puntos a formato CSV optimizado para Microsoft Excel.
 * Incluye la instrucción 'sep=,' para asegurar que Excel reconozca la coma como separador automáticamente.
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

    const rowValues = [
      p.id,
      p.nave,
      p.responsable,
      p.createdBy,
      p.closedBy || '',
      p.shift,
      p.status,
      semaforo,
      p.description,
      p.createdAt ? format(parseISO(p.createdAt), 'yyyy-MM-dd HH:mm') : '',
      p.targetClosureDate ? format(parseISO(p.targetClosureDate), 'yyyy-MM-dd') : '',
      p.closedAt ? format(parseISO(p.closedAt), 'yyyy-MM-dd HH:mm') : '',
      p.closingComment || '',
      daysElapsed,
      cumplimiento
    ];

    return rowValues.map(escapeCsvValue).join(',');
  });

  // 'sep=,' le indica a Excel explícitamente el delimitador a usar
  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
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

/**
 * Exporta los registros operativos (Ausentismo y Tiempo Extra) a formato CSV optimizado para Excel.
 */
export function exportOperativoToCSV(registros: RegistroOperativo[]) {
  if (!registros || registros.length === 0) return;

  const headers = [
    'ID Registro', 'Fecha', 'Nave', 'Turno', 'Jefe en Turno',
    'Ausentismo Total', 'A. Almacenista', 'A. Seguidor', 'A. Tractorista', 'A. Montacarguista', 'A. Supervisor', 'A. Jefe Area',
    'Tiempo Extra Total', 'E. Almacenista', 'E. Seguidor', 'E. Tractorista', 'E. Montacarguista', 'E. Supervisor', 'E. Jefe Area',
    'Balance Final', 'Notas/Observaciones', 'Fecha de Registro'
  ];

  const rows = registros.map(r => {
    const ab = r.ausentismoBreakdown || { almacenista: 0, seguidor: 0, tractorista: 0, montacarguista: 0, supervisor: 0, jefeArea: 0 };
    const eb = r.extraHoursBreakdown || { almacenista: 0, seguidor: 0, tractorista: 0, montacarguista: 0, supervisor: 0, jefeArea: 0 };
    const balance = r.tiempoExtraHours - r.ausentismoCount;

    const rowValues = [
      r.id,
      r.date,
      r.nave,
      `Turno ${r.shift}`,
      r.createdBy,
      r.ausentismoCount,
      ab.almacenista,
      ab.seguidor,
      ab.tractorista,
      ab.montacarguista,
      ab.supervisor,
      ab.jefeArea,
      r.tiempoExtraHours,
      eb.almacenista,
      eb.seguidor,
      eb.tractorista,
      eb.montacarguista,
      eb.supervisor,
      eb.jefeArea,
      balance,
      r.notes || '',
      r.createdAt ? format(parseISO(r.createdAt), 'yyyy-MM-dd HH:mm') : ''
    ];

    return rowValues.map(escapeCsvValue).join(',');
  });

  // 'sep=,' asegura compatibilidad inmediata con Excel
  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Reporte_Ausentismo_Operativo_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
