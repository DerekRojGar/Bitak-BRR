import { Punto, RegistroOperativo, TramoRecord, HeadcountRecord, EquipoMovilRecord, PlantillaEspecial, KpiLogistica } from './types';
import { format, parseISO, differenceInDays, isBefore, startOfDay, isValid } from 'date-fns';

/**
 * Escapa un valor para su uso en un archivo CSV, siguiendo el estándar RFC 4180.
 * - Enclava los campos en comillas dobles si contienen comas, saltos de línea o comillas.
 * - Escapa las comillas dobles duplicándolas.
 */
const escapeCsvValue = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) {
    return '';
  }
  const stringValue = String(value);
  
  if (/[",\n\r]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  
  return stringValue;
};

/**
 * Convierte un array de puntos a formato CSV optimizado para Microsoft Excel.
 * Utiliza sep=, y BOM para asegurar apertura directa.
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

  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\r\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Bitacora_Puntos_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exporta los registros operativos a formato CSV optimizado para Excel con la misma configuración técnica que la bitácora.
 */
export function exportOperativoToCSV(registros: RegistroOperativo[]) {
  if (!registros || registros.length === 0) return;

  const headers = [
    'ID Registro',
    'Fecha',
    'Nave',
    'Turno',
    'Jefe en Turno',
    'Ausentismo Total',
    'A. Almacenista',
    'A. Seguidor',
    'A. Tractorista',
    'A. Montacarguista',
    'A. Supervisor',
    'A. Jefe Area',
    'Total Tiempo Extra',
    'E. Almacenista',
    'E. Seguidor',
    'E. Tractorista',
    'E. Montacarguista',
    'E. Supervisor',
    'E. Jefe Area',
    'Balance Final',
    'Notas u Observaciones',
    'Fecha de Registro Sistema'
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

  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\r\n');

  // El BOM \uFEFF y sep=, son vitales para que Excel lo abra directamente con columnas y caracteres correctos
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Reporte_Ausentismo_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exporta el detalle de tramos y áreas a formato CSV optimizado para Excel.
 */
export function exportTramosToCSV(records: TramoRecord[]) {
  if (!records || records.length === 0) return;

  const headers = [
    'Nave',
    'Nombre del Área',
    'Tipo de Área',
    'Comisionado Estanterías',
    'Comisionado Niveles',
    'Comisionado Pou',
    'Comisionado NP',
    'GLT Huella Pou',
    'GLT Huella Espera',
    'GLT Pou',
    'GLT NP',
    'Ultima Actualización'
  ];

  const rows: string[] = [];

  records.forEach(record => {
    record.areas.forEach(area => {
      const rowValues = [
        record.nave,
        area.nombre,
        area.tipo,
        area.comisionado.estanterias || '',
        area.comisionado.niveles || '',
        area.comisionado.pou || 0,
        area.comisionado.np || 0,
        area.glt.huellaPou || 0,
        area.glt.huellaEspera || 0,
        area.glt.pou || 0,
        area.glt.np || 0,
        record.updatedAt ? format(parseISO(record.updatedAt), 'yyyy-MM-dd HH:mm') : ''
      ];
      rows.push(rowValues.map(escapeCsvValue).join(','));
    });
  });

  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\r\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Inventario_Tramos_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exporta el reporte de Headcount a CSV optimizado para Excel.
 */
export function exportHeadcountToCSV(records: HeadcountRecord[]) {
  if (!records || records.length === 0) return;

  const headers = [
    'Mes',
    'Nave',
    'Posición',
    'Debe T1',
    'Debe T2',
    'Debe T3',
    'Es T1',
    'Es T2',
    'Es T3',
    'Dif T1',
    'Dif T2',
    'Dif T3',
    'Notas',
    'Ultima Actualización'
  ];

  const rows: string[] = [];

  records.forEach(record => {
    Object.entries(record.data).forEach(([pos, entry]) => {
      const d1 = Number(entry.debe.t1) || 0;
      const d2 = Number(entry.debe.t2) || 0;
      const d3 = Number(entry.debe.t3) || 0;
      const e1 = Number(entry.es.t1) || 0;
      const e2 = Number(entry.es.t2) || 0;
      const e3 = Number(entry.es.t3) || 0;

      const rowValues = [
        record.month,
        record.nave,
        pos,
        d1, d2, d3,
        e1, e2, e3,
        e1 - d1, e2 - d2, e3 - d3,
        record.notes || '',
        record.updatedAt ? format(parseISO(record.updatedAt), 'yyyy-MM-dd HH:mm') : ''
      ];
      rows.push(rowValues.map(escapeCsvValue).join(','));
    });
  });

  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\r\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Bitacora_HC_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exporta el reporte de Equipos Móviles a CSV optimizado para Excel.
 */
export function exportEquiposToCSV(records: EquipoMovilRecord[]) {
  if (!records || records.length === 0) return;

  const headers = [
    'Mes',
    'Nave',
    'Equipo',
    'Debe',
    'Es',
    'Diferencia',
    'Notas',
    'Ultima Actualización'
  ];

  const rows: string[] = [];

  records.forEach(record => {
    Object.entries(record.data).forEach(([equipo, entry]) => {
      const debe = Number(entry.debe) || 0;
      const es = Number(entry.es) || 0;

      const rowValues = [
        record.month,
        record.nave,
        equipo,
        debe,
        es,
        es - debe,
        record.notes || '',
        record.updatedAt ? format(parseISO(record.updatedAt), 'yyyy-MM-dd HH:mm') : ''
      ];
      rows.push(rowValues.map(escapeCsvValue).join(','));
    });
  });

  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\r\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Inventario_Equipos_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exporta las plantillas especiales a CSV optimizado para Excel.
 */
export function exportPlantillasToCSV(records: PlantillaEspecial[]) {
  if (!records || records.length === 0) return;

  const headers = [
    'Tipo de Área',
    'Contenido de Plantilla',
    'Ultima Actualización'
  ];

  const rows = records.map(r => {
    const rowValues = [
      r.type === 'montajes' ? 'Montajes' : 'Hojalaterías',
      r.content,
      r.updatedAt ? format(parseISO(r.updatedAt), 'yyyy-MM-dd HH:mm') : ''
    ];
    return rowValues.map(escapeCsvValue).join(',');
  });

  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\r\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Plantillas_Especiales_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Exporta la configuración de KPIs a CSV optimizado para Excel.
 */
export function exportKpisToCSV(records: KpiLogistica[]) {
  if (!records || records.length === 0) return;

  const headers = [
    'Nave',
    'Rango Verde',
    'Rango Amarillo',
    'Rango Rojo',
    'Ultima Actualización'
  ];

  const rows = records.map(r => {
    const rowValues = [
      r.nave,
      r.verde,
      r.amarillo,
      r.rojo,
      r.updatedAt ? format(parseISO(r.updatedAt), 'yyyy-MM-dd HH:mm') : ''
    ];
    return rowValues.map(escapeCsvValue).join(',');
  });

  const csvContent = [
    'sep=,',
    headers.map(escapeCsvValue).join(','),
    ...rows
  ].join('\r\n');

  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `Configuracion_KPIs_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
